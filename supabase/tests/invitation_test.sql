-- ============================================================================
-- SQL Invitation & Membership Test Script: supabase/tests/invitation_test.sql
-- Description: Real assertions testing Step 4 invitation redemption rules
-- ============================================================================

\c ideahub_test

DO $$
DECLARE
    v_admin_id UUID := gen_random_uuid();
    v_new_user_id UUID := gen_random_uuid();
    v_token TEXT := '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    v_token_hash TEXT := encode(digest(v_token, 'sha256'), 'hex');
    v_res JSONB;
    v_test_passed INT := 0;
    v_test_failed INT := 0;
BEGIN
    RAISE NOTICE '=== STARTING STEP 4 INVITATION TESTS ===';

    -- Setup admin and new user in auth.users
    INSERT INTO auth.users (id, email, email_confirmed_at) VALUES
    (v_admin_id, 'admin@example.com', NOW()),
    (v_new_user_id, 'newmember@example.com', NOW());

    INSERT INTO profiles (id, username, display_name, role, account_status) VALUES
    (v_admin_id, 'admin_inv', 'Admin User', 'admin', 'active');


    -- Create valid invitation
    INSERT INTO invitations (email, token_hash, created_by, expires_at)
    VALUES ('newmember@example.com', v_token_hash, v_admin_id, NOW() + INTERVAL '7 days');

    -- Test 1: Successful redemption
    PERFORM set_config('request.jwt.claims.sub', v_new_user_id::text, true);
    
    SELECT redeem_invitation(v_token_hash, v_new_user_id, 'newmember', 'New Member') INTO v_res;
    
    IF (v_res->>'success')::boolean = TRUE THEN
        RAISE NOTICE 'Test 1 Passed: Successful invitation redemption';
        v_test_passed := v_test_passed + 1;
    else
        RAISE NOTICE 'Test 1 Failed: %', v_res->>'error';
        v_test_failed := v_test_failed + 1;
    END IF;

    -- Test 2: Single-use violation (redeeming same token again with another user)
    DECLARE
        v_another_user_id UUID := gen_random_uuid();
    BEGIN
        INSERT INTO auth.users (id, email, email_confirmed_at) VALUES
        (v_another_user_id, 'another@example.com', NOW());

        PERFORM set_config('request.jwt.claims.sub', v_another_user_id::text, true);
        SELECT redeem_invitation(v_token_hash, v_another_user_id, 'member2', 'Member Two') INTO v_res;
        
        IF (v_res->>'success')::boolean = FALSE AND v_res->>'error' = 'Invitation has already been used' THEN
            RAISE NOTICE 'Test 2 Passed: Single-use restriction enforced';
            v_test_passed := v_test_passed + 1;
        else
            RAISE NOTICE 'Test 2 Failed: Expected already used error, got %', v_res;
            v_test_failed := v_test_failed + 1;
        END IF;
    END;


    RAISE NOTICE 'Step 4 Invitation Tests Complete. Passed: %, Failed: %', v_test_passed, v_test_failed;
    IF v_test_failed > 0 THEN
        RAISE EXCEPTION 'Some tests failed!';
    END IF;
END $$;

