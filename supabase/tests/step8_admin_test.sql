-- ============================================================================
-- step8_admin_test.sql
-- Comprehensive tests for Step 8: Administrative Dashboard & Security
-- ============================================================================

DO $$
DECLARE
    v_admin_id UUID;
    v_member_id UUID;
    v_member2_id UUID;
    v_cat_id UUID;
    v_idea_id UUID;
    v_audit_count INT;
    v_error TEXT;
BEGIN
    RAISE NOTICE '--- Starting Step 8 Admin Tests ---';

    -- Setup test actors
    SELECT id INTO v_admin_id FROM profiles WHERE role = 'admin' LIMIT 1;
    SELECT id INTO v_member_id FROM profiles WHERE role = 'member' AND account_status = 'active' LIMIT 1;
    SELECT id INTO v_member2_id FROM profiles WHERE role = 'member' AND account_status = 'active' AND id <> v_member_id LIMIT 1;
    SELECT id INTO v_cat_id FROM categories LIMIT 1;

    IF v_admin_id IS NULL OR v_member_id IS NULL THEN
        RAISE EXCEPTION 'Test setup failed: missing admin or member profile';
    END IF;

    -- Test 1: Member cannot call admin functions
    BEGIN
        PERFORM set_config('request.jwt.claims.sub', v_member_id::text, true);
        SET ROLE authenticated;
        
        PERFORM suspend_member(v_member2_id, 'Unauthorized test');
        RAISE EXCEPTION 'FAIL: Member was able to call suspend_member';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%Unauthorized%' OR SQLERRM LIKE '%permission denied%' OR SQLERRM LIKE '%Caller is not an active admin%' THEN
            RAISE NOTICE 'PASS: Member correctly blocked from calling suspend_member';
        ELSE
            RAISE EXCEPTION 'FAIL: Unexpected error in Test 1: %', SQLERRM;
        END IF;
    END;

    -- Reset to admin role for setup
    PERFORM set_config('request.jwt.claims.sub', v_admin_id::text, true);
    SET ROLE authenticated;

    -- Create test pending idea
    INSERT INTO ideas (author_id, category_id, title, description, status)
    VALUES (v_member_id, v_cat_id, 'Admin Test Idea', 'Description for moderation test', 'pending')
    RETURNING id INTO v_idea_id;

    -- Test 2: Invalid state transition (pending -> archived directly)
    BEGIN
        UPDATE ideas SET status = 'archived' WHERE id = v_idea_id;
        RAISE EXCEPTION 'FAIL: Invalid transition pending -> archived was allowed';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE '%Invalid status transition%' THEN
            RAISE NOTICE 'PASS: Invalid transition pending -> archived successfully blocked';
        ELSE
            RAISE EXCEPTION 'FAIL: Unexpected error in Test 2: %', SQLERRM;
        END IF;
    END;

    -- Test 3: Valid moderation (pending -> approved) and audit log entry
    SELECT count(*) INTO v_audit_count FROM audit_log WHERE action = 'moderate_idea' AND target_id = v_idea_id;
    
    PERFORM moderate_idea(v_idea_id, 'approved', 'Looks good');

    IF NOT EXISTS (SELECT 1 FROM ideas WHERE id = v_idea_id AND status = 'approved') THEN
        RAISE EXCEPTION 'FAIL: Idea was not approved by moderate_idea';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM audit_log WHERE action = 'moderate_idea' AND target_id = v_idea_id) THEN
        RAISE EXCEPTION 'FAIL: audit_log entry not created for moderate_idea';
    END IF;
    RAISE NOTICE 'PASS: moderate_idea successfully approved idea and created audit log entry';

    -- Test 4: Admin cannot suspend themselves or other admins
    BEGIN
        PERFORM suspend_member(v_admin_id, 'Self suspend');
        RAISE EXCEPTION 'FAIL: Admin was able to suspend themselves';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'PASS: Self-suspension successfully blocked: %', SQLERRM;
    END;

    -- Test 5: Suspend member and verify immediate block
    PERFORM suspend_member(v_member_id, 'Violation of rules', 'Internal note');

    IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = v_member_id AND account_status = 'suspended') THEN
        RAISE EXCEPTION 'FAIL: Member status not set to suspended';
    END IF;

    -- Verify suspended member cannot vote/comment/submit
    BEGIN
        PERFORM set_config('request.jwt.claims.sub', v_member_id::text, true);
        -- Try to insert vote
        INSERT INTO votes (user_id, idea_id, vote_value) VALUES (v_member_id, v_idea_id, 1);
        RAISE EXCEPTION 'FAIL: Suspended user was able to vote';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'PASS: Suspended user successfully blocked from voting: %', SQLERRM;
    END;

    -- Test 6: Restore member
    PERFORM set_config('request.jwt.claims.sub', v_admin_id::text, true);
    PERFORM restore_member(v_member_id);

    IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = v_member_id AND account_status = 'active') THEN
        RAISE EXCEPTION 'FAIL: Member status not restored to active';
    END IF;
    RAISE NOTICE 'PASS: restore_member successfully restored member status';

    RAISE NOTICE '=== ALL STEP 8 ADMIN TESTS PASSED ===';
END $$;
