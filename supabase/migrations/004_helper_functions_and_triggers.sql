-- ============================================================================
-- Migration: 004_helper_functions_and_triggers.sql
-- Description: Helper functions, updated_at trigger, and role/status protection trigger
-- Safe to re-run: Yes (uses CREATE OR REPLACE / CREATE TRIGGER IF NOT EXISTS)
-- ============================================================================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to profiles, ideas, votes, comments
DO $$ BEGIN
    CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TRIGGER update_ideas_updated_at BEFORE UPDATE ON ideas
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TRIGGER update_votes_updated_at BEFORE UPDATE ON votes
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- Function to prevent non-admins from changing their own role or account_status
CREATE OR REPLACE FUNCTION protect_profile_role_and_status()
RETURNS TRIGGER AS $$
DECLARE
    current_user_role user_role;
    is_admin boolean;
BEGIN
    -- Check if executing user is an admin
    SELECT (role = 'admin') INTO is_admin
    FROM profiles
    WHERE id = auth.uid();

    -- If not an admin, ensure role and account_status cannot be changed by user
    IF NOT COALESCE(is_admin, FALSE) THEN
        IF NEW.role IS DISTINCT FROM OLD.role THEN
            RAISE EXCEPTION 'Unauthorized: you cannot change your own role';
        END IF;
        IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
            RAISE EXCEPTION 'Unauthorized: you cannot change your own account status';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DO $$ BEGIN
    CREATE TRIGGER enforce_profile_protection BEFORE UPDATE ON profiles
        FOR EACH ROW EXECUTE FUNCTION protect_profile_role_and_status();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
