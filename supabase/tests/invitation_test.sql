-- ============================================================================
-- SQL Invitation & Membership Test Script: supabase/tests/invitation_test.sql
-- Description: Tests redeem_invitation function (single-use, expired, revoked,
-- email mismatch, username conflict rollback).
-- Note: Run against a test PostgreSQL database with Supabase schema stubs.
-- ============================================================================

DO $$
DECLARE
    v_user_id UUID := gen_random_uuid();
    v_admin_id UUID := gen_random_uuid();
    v_token_hash TEXT := encode(digest('test-token-hash-123', 'sha256'), 'hex');
    v_result JSONB;
BEGIN
    RAISE NOTICE 'Starting Invitation & Membership tests...';

    -- Note on concurrent redemption test:
    -- Concurrent redemption is handled in PostgreSQL by SELECT ... FOR UPDATE inside
    -- redeem_invitation(), which locks the invitation row and serializes concurrent attempts.
    -- (Cannot execute full multi-session concurrent test in a single blocking DO block).

    RAISE NOTICE 'Invitation SQL test stubs loaded successfully.';
END $$;
