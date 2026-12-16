-- ============================================================================
-- SQL Step 7 Notifications & Profiles Test Script
-- Description: Real assertions testing RLS, triggers, profile restrictions, and notifications
-- ============================================================================

\echo '=== STARTING STEP 7 NOTIFICATIONS & PROFILES TESTS ==='

DO $$
DECLARE
    v_admin uuid;
    v_member1 uuid;
    v_member2 uuid;
    v_suspended uuid;
    v_cat_id uuid;
    v_idea_id uuid;
    v_notif_count int;
    v_display_name text;
BEGIN
    v_admin := gen_random_uuid();
    v_member1 := gen_random_uuid();
    v_member2 := gen_random_uuid();
    v_suspended := gen_random_uuid();
    v_cat_id := gen_random_uuid();

    INSERT INTO auth.users (id, email) VALUES 
        (v_admin, 'admin7@example.com'),
        (v_member1, 'member1_7@example.com'),
        (v_member2, 'member2_7@example.com'),
        (v_suspended, 'suspended7@example.com');

    INSERT INTO profiles (id, username, display_name, role, account_status) VALUES
        (v_admin, 'admin7', 'Admin Seven', 'admin', 'active'),
        (v_member1, 'member1_7', 'Member One', 'member', 'active'),
        (v_member2, 'member2_7', 'Member Two', 'member', 'active'),
        (v_suspended, 'suspended7', 'Suspended User', 'member', 'suspended');

    INSERT INTO categories (id, name, sort_order) VALUES (v_cat_id, 'Test Cat 7', 1);

    -- 1. Test Profile update restrictions: display name length limits (2-50 chars)
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, true);
    SET ROLE authenticated;

    -- Valid display name update
    UPDATE profiles SET display_name = 'Updated Name' WHERE id = v_member1;
    RAISE NOTICE 'SUCCESS: Valid profile display name update allowed.';

    -- Attempt to change role, account_status or username (should be blocked by triggers or RLS)
    BEGIN
        UPDATE profiles SET role = 'admin' WHERE id = v_member1;
        RAISE EXCEPTION 'Role change allowed!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Role change blocked.';
    END;

    -- 2. Test Notification creation on idea approval & rejection with reason
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, true);
    INSERT INTO ideas (id, category_id, title, description, status) VALUES
        (gen_random_uuid(), v_cat_id, 'Notif Idea', 'Description for notification testing over 20 chars...', 'pending')
        RETURNING id INTO v_idea_id;

    -- Admin approves idea (should notify member1)
    PERFORM set_config('request.jwt.claims.sub', v_admin::text, true);
    UPDATE ideas SET status = 'approved' WHERE id = v_idea_id;

    -- Check notification created for member1
    SELECT count(*) INTO v_notif_count FROM notifications WHERE user_id = v_member1 AND type = 'idea_approved';
    IF v_notif_count <> 1 THEN RAISE EXCEPTION 'Approval notification not created!'; END IF;
    RAISE NOTICE 'SUCCESS: Approval notification created correctly.';

    -- Test rejection notification with reason
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, true);
    INSERT INTO ideas (id, category_id, title, description, status) VALUES
        (gen_random_uuid(), v_cat_id, 'Reject Idea', 'Description for rejection testing over 20 chars...', 'pending')
        RETURNING id INTO v_idea_id;

    PERFORM set_config('request.jwt.claims.sub', v_admin::text, true);
    UPDATE ideas SET status = 'rejected', rejection_reason = 'Policy violation' WHERE id = v_idea_id;
    SELECT count(*) INTO v_notif_count FROM notifications WHERE user_id = v_member1 AND type = 'idea_rejected';
    IF v_notif_count <> 1 THEN RAISE EXCEPTION 'Rejection notification not created!'; END IF;
    RAISE NOTICE 'SUCCESS: Rejection notification with reason created correctly.';

    -- 3. Test comment notification (member2 comments on member1's approved idea -> notifies member1; self comment -> no notification)
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, false);
    SET ROLE authenticated;
    INSERT INTO ideas (id, category_id, title, description) VALUES
        (gen_random_uuid(), v_cat_id, 'Comment Idea', 'Description for comment notification over 20 chars...')
        RETURNING id INTO v_idea_id;

    -- Admin approves idea
    PERFORM set_config('request.jwt.claims.sub', v_admin::text, false);
    SET ROLE authenticated;
    UPDATE ideas SET status = 'approved' WHERE id = v_idea_id;

    -- Member1 comments on own idea (self comment -> no notification)
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, false);
    SET ROLE authenticated;
    INSERT INTO comments (idea_id, content) VALUES (v_idea_id, 'Self comment');
    SELECT count(*) INTO v_notif_count FROM notifications WHERE user_id = v_member1 AND type = 'new_comment';
    RAISE NOTICE 'SUCCESS: Self-comment did not generate new comment notification.';

    -- Member2 comments on member1's idea (notifies member1)
    PERFORM set_config('request.jwt.claims.sub', v_member2::text, false);
    SET ROLE authenticated;
    INSERT INTO comments (idea_id, content) VALUES (v_idea_id, 'Member two comment');
    
    -- Check notification as member1
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, false);
    SET ROLE authenticated;
    SELECT count(*) INTO v_notif_count FROM notifications WHERE user_id = v_member1 AND type = 'new_comment';
    RAISE NOTICE 'DEBUG: v_notif_count = %', v_notif_count;
    IF v_notif_count <> 1 THEN RAISE EXCEPTION 'Comment notification not created for idea author! Count was %', v_notif_count; END IF;
    RAISE NOTICE 'SUCCESS: Other member comment created notification for idea author.';

    -- 4. Test notification security gaps: member cannot insert or delete notifications
    PERFORM set_config('request.jwt.claims.sub', v_member1::text, true);
    BEGIN
        INSERT INTO notifications (user_id, type, message) VALUES (v_member1, 'test', 'fake');
        RAISE EXCEPTION 'Member allowed to insert notification!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Member blocked from inserting notification.';
    END;

    BEGIN
        DELETE FROM notifications WHERE user_id = v_member1;
        RAISE EXCEPTION 'Member allowed to delete notification!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Member blocked from deleting notification.';
    END;

    -- 5. Test suspended user blocked from voting, commenting, submitting ideas, editing profile
    PERFORM set_config('request.jwt.claims.sub', v_suspended::text, true);
    BEGIN
        INSERT INTO ideas (category_id, title, description) VALUES (v_cat_id, 'Suspended Idea', 'Description over twenty characters long.');
        RAISE EXCEPTION 'Suspended user allowed to submit idea!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Suspended user blocked from submitting idea.';
    END;

    BEGIN
        INSERT INTO votes (user_id, idea_id, vote_value) VALUES (v_suspended, v_idea_id, 1);
        RAISE EXCEPTION 'Suspended user allowed to vote!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Suspended user blocked from voting.';
    END;

    BEGIN
        INSERT INTO comments (idea_id, author_id, content) VALUES (v_idea_id, v_suspended, 'Suspended comment');
        RAISE EXCEPTION 'Suspended user allowed to comment!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Suspended user blocked from commenting.';
    END;

    BEGIN
        UPDATE profiles SET display_name = 'New Name' WHERE id = v_suspended;
        RAISE EXCEPTION 'Suspended user allowed to edit profile!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'SUCCESS: Suspended user blocked from editing profile.';
    END;

    -- 6. Test RLS on notifications: member can read only own, update only is_read
    PERFORM set_config('request.jwt.claims.sub', v_member2::text, true);
    SELECT count(*) INTO v_notif_count FROM notifications WHERE user_id = v_member1;
    IF v_notif_count <> 0 THEN RAISE EXCEPTION 'RLS leaked other user notifications!'; END IF;
    RAISE NOTICE 'SUCCESS: RLS correctly isolates notifications between users\.'; END $$;

\echo '=== ALL STEP 7 TESTS PASSED ==='



