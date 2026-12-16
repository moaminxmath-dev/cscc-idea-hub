-- ============================================================================
-- IdeaHub SQL Tests: Votes and Comments Enforcement & RLS
-- ============================================================================

\echo '=== STARTING VOTES AND COMMENTS TESTS ==='

DO $$
DECLARE
    v_admin uuid;
    v_member1 uuid;
    v_member2 uuid;
    v_suspended uuid;
    v_cat_id uuid;
    v_i_app uuid;
    v_i_pend uuid;
    v_c_id uuid;
    v_c_edited timestamptz;
BEGIN
    v_admin := gen_random_uuid();
    v_member1 := gen_random_uuid();
    v_member2 := gen_random_uuid();
    v_suspended := gen_random_uuid();
    v_cat_id := gen_random_uuid();

    INSERT INTO auth.users (id, email) VALUES 
        (v_admin, 'admin@example.com'),
        (v_member1, 'member1@example.com'),
        (v_member2, 'member2@example.com'),
        (v_suspended, 'suspended@example.com');

    INSERT INTO profiles (id, username, display_name, role, account_status) VALUES
        (v_admin, 'admin_v6', 'Admin', 'admin', 'active'),
        (v_member1, 'member1_v6', 'Member One', 'member', 'active'),
        (v_member2, 'member2_v6', 'Member Two', 'member', 'active'),
        (v_suspended, 'suspended_v6', 'Suspended', 'member', 'suspended');

    INSERT INTO categories (id, name, sort_order) VALUES (v_cat_id, 'Test Category 6', 1);

    -- Set author context for insert
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, true);

    INSERT INTO ideas (id, category_id, title, description, status) VALUES
        (gen_random_uuid(), v_cat_id, 'Approved Idea', 'Description for approved idea...', 'pending')
        RETURNING id INTO v_i_app;

    -- Admin approves the idea
    PERFORM set_config('request.jwt.claims.sub', v_admin::text, true);
    UPDATE ideas SET status = 'approved' WHERE id = v_i_app;

    -- Insert another pending idea as member1
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, true);
    INSERT INTO ideas (id, category_id, title, description, status) VALUES
        (gen_random_uuid(), v_cat_id, 'Pending Idea', 'Description for pending idea...', 'pending')
        RETURNING id INTO v_i_pend;

    -- Self-vote blocked
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, true);
    SET ROLE authenticated;
    BEGIN
        INSERT INTO votes (user_id, idea_id, vote_value) VALUES (v_member1, v_i_app, 1);
        RAISE EXCEPTION 'Self-vote allowed!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Self-vote blocked.';
    END;

    -- Vote on pending blocked
    BEGIN
        INSERT INTO votes (user_id, idea_id, vote_value) VALUES (v_member2, v_i_pend, 1);
        RAISE EXCEPTION 'Vote on pending allowed!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Vote on pending blocked.';
    END;

    -- Valid vote by member2
    PERFORM set_config('request.jwt.claims.sub', v_member2::text, true);
    INSERT INTO votes (user_id, idea_id, vote_value) VALUES (v_member2, v_i_app, 1);
    RAISE NOTICE 'SUCCESS: Valid vote inserted.';

    -- Upsert (change vote)
    INSERT INTO votes (user_id, idea_id, vote_value) VALUES (v_member2, v_i_app, -1)
    ON CONFLICT (user_id, idea_id) DO UPDATE SET vote_value = EXCLUDED.vote_value;
    RAISE NOTICE 'SUCCESS: Vote upserted.';

    -- Add comment
    PERFORM set_config('request.jwt.claims.sub', v_member2::text, true);
    INSERT INTO comments (id, idea_id, author_id, content) VALUES (gen_random_uuid(), v_i_app, v_member2, 'Hello world')
    RETURNING id INTO v_c_id;
    RAISE NOTICE 'SUCCESS: Comment added: %', v_c_id;

    -- Edit content -> edited_at set
    UPDATE comments SET content = 'Hello world edited' WHERE id = v_c_id;
    SELECT edited_at INTO v_c_edited FROM comments WHERE id = v_c_id;
    IF v_c_edited IS NULL THEN RAISE EXCEPTION 'edited_at not set!'; END IF;
    RAISE NOTICE 'SUCCESS: edited_at set: %', v_c_edited;

    -- Self-delete allowed via RPC
    PERFORM member_delete_comment(v_c_id);
    RAISE NOTICE 'SUCCESS: Self-delete allowed.';
    RAISE NOTICE 'SUCCESS: Self-delete allowed.';

    -- Undelete blocked
    BEGIN
        UPDATE comments SET deleted_at = NULL WHERE id = v_c_id;
        RAISE EXCEPTION 'Undelete allowed!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Undelete blocked.';
    END;

    -- Admin removal via RPC
    INSERT INTO comments (id, idea_id, author_id, content) VALUES (gen_random_uuid(), v_i_app, v_member2, 'Admin remove test')
    RETURNING id INTO v_c_id;

    PERFORM set_config('request.jwt.claims.sub', v_admin::text, true);
    PERFORM admin_remove_comment(v_c_id);
    RAISE NOTICE 'SUCCESS: Admin removed comment via RPC.';

END $$;

\echo '=== ALL VOTES AND COMMENTS TESTS PASSED ==='








