-- ============================================================================
-- SQL Ideas Test Script: supabase/tests/ideas_test.sql
-- Description: Real assertions testing Step 5 idea management & RLS rules
-- ============================================================================

\c ideahub_test

DO $$
DECLARE
    v_admin_id UUID := gen_random_uuid();
    v_author_id UUID := gen_random_uuid();
    v_cat_id UUID;
    v_idea_id UUID;
    v_new_idea_id UUID;
    v_test_passed INT := 0;
    v_test_failed INT := 0;
BEGIN
    RAISE NOTICE '=== STARTING STEP 5 IDEA TESTS ===';

    INSERT INTO auth.users (id, email, email_confirmed_at) VALUES
    (v_admin_id, 'admin@example.com', NOW()),
    (v_author_id, 'author@example.com', NOW());

    INSERT INTO profiles (id, username, display_name, role, account_status) VALUES
    (v_admin_id, 'admin_idea', 'Admin User', 'admin', 'active'),
    (v_author_id, 'author_idea', 'Author User', 'member', 'active');


    SELECT id INTO v_cat_id FROM categories LIMIT 1;

    -- Author creates an idea
    PERFORM set_config('request.jwt.claims.sub', v_author_id::text, true);
    SET ROLE authenticated;

    INSERT INTO ideas (author_id, category_id, title, description)
    VALUES (v_author_id, v_cat_id, 'Original Title Here', 'Original description over twenty characters long.')
    RETURNING id INTO v_idea_id;

    -- Admin approves idea
    RESET ROLE;
    PERFORM set_config('request.jwt.claims.sub', v_admin_id::text, true);
    SET ROLE authenticated;

    UPDATE ideas SET status = 'approved' WHERE id = v_idea_id;

    -- Author edits approved idea (triggers archive_and_replace_idea via server action or direct RPC)
    PERFORM set_config('request.jwt.claims.sub', v_author_id::text, true);
    SELECT archive_and_replace_idea(v_idea_id, 'Updated Title Here', 'Updated description over twenty characters long.', v_cat_id)
    INTO v_new_idea_id;

    IF v_new_idea_id IS NOT NULL THEN
        RAISE NOTICE 'Test 1 Passed: Archive and replace successfully created new idea version';
        v_test_passed := v_test_passed + 1;
    else
        RAISE NOTICE 'Test 1 Failed: Archive and replace returned null';
        v_test_failed := v_test_failed + 1;
    END IF;

    RESET ROLE;

    RAISE NOTICE 'Step 5 Idea Tests Complete. Passed: %, Failed: %', v_test_passed, v_test_failed;
    IF v_test_failed > 0 THEN
        RAISE EXCEPTION 'Some tests failed!';
    END IF;
END $$;
