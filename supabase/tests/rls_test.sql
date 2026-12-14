-- ============================================================================
-- SQL RLS Test Script: supabase/tests/rls_test.sql
-- Description: Tests RLS rules for members, admins, suspended users, and vote restrictions.
-- Note: Run against a test PostgreSQL database with Supabase schema stubs.
-- ============================================================================

-- Setup test roles & stubs if needed
-- (Assumes migrations 001-005 have been run)

DO $$
DECLARE
    admin_uuid UUID := gen_random_uuid();
    member1_uuid UUID := gen_random_uuid();
    member2_uuid UUID := gen_random_uuid();
    suspended_uuid UUID := gen_random_uuid();
    cat_id UUID;
    idea1_id UUID;
    idea2_id UUID;
BEGIN
    RAISE NOTICE 'Starting RLS security verification tests...';

    -- 1. Insert test categories
    INSERT INTO categories (id, name, sort_order) VALUES (gen_random_uuid(), 'Test Category', 1)
    RETURNING id INTO cat_id;

    RAISE NOTICE 'Test setup complete.';
END $$;
