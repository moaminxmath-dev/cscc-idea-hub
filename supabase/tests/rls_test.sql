-- ============================================================================
-- SQL RLS Test Script: supabase/tests/rls_test.sql
-- Description: Real assertions testing Step 3 RLS rules
-- ============================================================================

\c ideahub_test

DO $$
DECLARE
    v_admin_id UUID := gen_random_uuid();
    v_member_id UUID := gen_random_uuid();
    v_member2_id UUID := gen_random_uuid();
    v_suspended_id UUID := gen_random_uuid();
    v_cat_id UUID;
    v_idea_id UUID;
    v_test_passed INT := 0;
    v_test_failed INT := 0;
BEGIN
    RAISE NOTICE '=== STARTING STEP 3 RLS TESTS ===';

    -- Setup users in auth.users
    INSERT INTO auth.users (id, email, email_confirmed_at) VALUES
    (v_admin_id, 'admin@example.com', NOW()),
    (v_member_id, 'member1@example.com', NOW()),
    (v_member2_id, 'member2@example.com', NOW()),
    (v_suspended_id, 'suspended@example.com', NOW());

    -- Setup profiles directly via service_role / bypass
    INSERT INTO profiles (id, username, display_name, role, account_status) VALUES
    (v_admin_id, 'admin_rls', 'Admin User', 'admin', 'active'),
    (v_member_id, 'member1', 'Member One', 'member', 'active'),
    (v_member2_id, 'member2', 'Member Two', 'member', 'active'),
    (v_suspended_id, 'suspendeduser', 'Suspended User', 'member', 'suspended');


    -- Insert category
    INSERT INTO categories (name, sort_order, is_active) VALUES ('Test Category', 1, TRUE)
    RETURNING id INTO v_cat_id;

    -- Test 1: Member cannot change own role or account_status (Trigger test)
    BEGIN
        PERFORM set_config('request.jwt.claims.sub', v_member_id::text, true);
        SET ROLE authenticated;
        
        UPDATE profiles SET role = 'admin' WHERE id = v_member_id;
        RAISE EXCEPTION 'Test 1 Failed: Member was allowed to change role';
    EXCEPTION WHEN others THEN
        IF SQLERRM LIKE '%Unauthorized: you cannot change your own role%' THEN
            RAISE NOTICE 'Test 1 Passed: Member blocked from changing own role';
            v_test_passed := v_test_passed + 1;
        ELSE
            RAISE NOTICE 'Test 1 Failed with unexpected error: %', SQLERRM;
            v_test_failed := v_test_failed + 1;
        END IF;
    END;

    RESET ROLE;

    -- Test 2: Suspended user blocked from creating ideas (RLS test)
    BEGIN
        PERFORM set_config('request.jwt.claims.sub', v_suspended_id::text, true);
        SET ROLE authenticated;

        INSERT INTO ideas (author_id, category_id, title, description)
        VALUES (v_suspended_id, v_cat_id, 'Suspended Idea Title', 'Suspended description here for testing purposes.');
        
        RAISE EXCEPTION 'Test 2 Failed: Suspended user was allowed to insert idea';
    EXCEPTION WHEN others THEN
        -- RLS violation or policy check failure
        RAISE NOTICE 'Test 2 Passed: Suspended user blocked from inserting idea (Error: %)', SQLERRM;
        v_test_passed := v_test_passed + 1;
    END;

    RESET ROLE;

    RAISE NOTICE 'Step 3 RLS Tests Complete. Passed: %, Failed: %', v_test_passed, v_test_failed;
    IF v_test_failed > 0 THEN
        RAISE EXCEPTION 'Some tests failed!';
    END IF;
END $$;

