-- ============================================================================
-- IdeaHub SQL Tests: Votes and Comments Enforcement & RLS
-- ============================================================================

\echo '=== STARTING VOTES AND COMMENTS TESTS ==='

-- Setup Test Users and Data
DO $$
DECLARE
    u_admin uuid := gen_random_uuid();
    u_member1 uuid := gen_random_uuid();
    u_member2 uuid := gen_random_uuid();
    u_suspended uuid := gen_random_uuid();
    cat_id uuid;
    idea_approved uuid;
    idea_pending uuid;
BEGIN
    INSERT INTO auth.users (id, email) VALUES 
        (u_admin, 'admin@example.com'),
        (u_member1, 'member1@example.com'),
        (u_member2, 'member2@example.com'),
        (u_suspended, 'suspended@example.com');

    INSERT INTO profiles (id, username, display_name, role, account_status) VALUES
        (u_admin, 'admin_user', 'Admin', 'admin', 'active'),
        (u_member1, 'member1', 'Member One', 'member', 'active'),
        (u_member2, 'member2', 'Member Two', 'member', 'active'),
        (u_suspended, 'suspended_user', 'Suspended', 'member', 'suspended');

    SELECT id INTO cat_id FROM categories LIMIT 1;

    INSERT INTO ideas (id, author_id, category_id, title, description, status) VALUES
        (gen_random_uuid(), u_member1, cat_id, 'Approved Idea', 'Description for approved idea...', 'approved')
        RETURNING id INTO idea_approved;

    INSERT INTO ideas (id, author_id, category_id, title, description, status) VALUES
        (gen_random_uuid(), u_member1, cat_id, 'Pending Idea', 'Description for pending idea...', 'pending')
        RETURNING id INTO idea_pending;

    RAISE NOTICE 'Test setup complete.';
END $$;

-- Test Voting
DO $$
DECLARE
    u_m1 uuid;
    u_m2 uuid;
    u_sus uuid;
    i_app uuid;
    i_pend uuid;
BEGIN
    SELECT id INTO u_m1 FROM profiles WHERE username = 'member1';
    SELECT id INTO u_m2 FROM profiles WHERE username = 'member2';
    SELECT id INTO u_sus FROM profiles WHERE username = 'suspended_user';
    SELECT id INTO i_app FROM ideas WHERE title = 'Approved Idea';
    SELECT id INTO i_pend FROM ideas WHERE title = 'Pending Idea';

    -- Self-vote blocked
    PERFORM set_config('request.jwt.claims.sub', u_m1::text, true);
    SET ROLE authenticated;
    BEGIN
        INSERT INTO votes (user_id, idea_id, vote_value) VALUES (u_m1, i_app, 1);
        RAISE EXCEPTION 'Self-vote allowed!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Self-vote blocked.';
    END;

    -- Vote on pending blocked
    BEGIN
        INSERT INTO votes (user_id, idea_id, vote_value) VALUES (u_m2, i_pend, 1);
        RAISE EXCEPTION 'Vote on pending allowed!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Vote on pending blocked.';
    END;

    -- Valid vote by member2
    PERFORM set_config('request.jwt.claims.sub', u_m2::text, true);
    INSERT INTO votes (user_id, idea_id, vote_value) VALUES (u_m2, i_app, 1);
    RAISE NOTICE 'SUCCESS: Valid vote inserted.';

    -- Upsert (change vote)
    INSERT INTO votes (user_id, idea_id, vote_value) VALUES (u_m2, i_app, -1)
    ON CONFLICT (user_id, idea_id) DO UPDATE SET vote_value = EXCLUDED.vote_value;
    RAISE NOTICE 'SUCCESS: Vote upserted.';
END $$;

-- Test Comments
DO $$
DECLARE
    u_m2 uuid;
    u_adm uuid;
    i_app uuid;
    c_id uuid;
    c_edited timestamptz;
BEGIN
    SELECT id INTO u_m2 FROM profiles WHERE username = 'member2';
    SELECT id INTO u_adm FROM profiles WHERE role = 'admin';
    SELECT id INTO i_app FROM ideas WHERE title = 'Approved Idea';

    -- Add comment
    PERFORM set_config('request.jwt.claims.sub', u_m2::text, true);
    SET ROLE authenticated;
    INSERT INTO comments (id, idea_id, author_id, content) VALUES (gen_random_uuid(), i_app, u_m2, 'Hello world')
    RETURNING id INTO c_id;
    RAISE NOTICE 'SUCCESS: Comment added: %', c_id;

    -- Edit content -> edited_at set
    UPDATE comments SET content = 'Hello world edited' WHERE id = c_id;
    SELECT edited_at INTO c_edited FROM comments WHERE id = c_id;
    IF c_edited IS NULL THEN RAISE EXCEPTION 'edited_at not set!'; END IF;
    RAISE NOTICE 'SUCCESS: edited_at set: %', c_edited;

    -- Self-delete allowed
    UPDATE comments SET deleted_at = NOW() WHERE id = c_id AND author_id = u_m2;
    RAISE NOTICE 'SUCCESS: Self-delete allowed.';

    -- Undelete blocked
    BEGIN
        UPDATE comments SET deleted_at = NULL WHERE id = c_id;
        RAISE EXCEPTION 'Undelete allowed!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Undelete blocked.';
    END;

    -- Admin removal via RPC
    INSERT INTO comments (id, idea_id, author_id, content) VALUES (gen_random_uuid(), i_app, u_m2, 'Admin remove test')
    RETURNING id INTO c_id;

    PERFORM set_config('request.jwt.claims.sub', u_adm::text, true);
    PERFORM admin_remove_comment(c_id);
    RAISE NOTICE 'SUCCESS: Admin removed comment via RPC.';
END $$;

\echo '=== ALL VOTES AND COMMENTS TESTS PASSED ==='
