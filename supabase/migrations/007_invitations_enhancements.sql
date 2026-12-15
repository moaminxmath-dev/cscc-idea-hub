-- ============================================================================
-- Migration: 007_invitations_enhancements.sql
-- Description: Add revoked_at to invitations and create redeem_invitation function
-- Safe to re-run: Yes
-- ============================================================================

-- Add revoked_at column to invitations if not exists
DO $$ BEGIN
    ALTER TABLE invitations ADD COLUMN revoked_at TIMESTAMPTZ;
EXCEPTION
    WHEN duplicate_column THEN null;
END $$;

-- Create redeem_invitation function with strict validation and security definer
CREATE OR REPLACE FUNCTION redeem_invitation(
    p_token_hash TEXT,
    p_user_id UUID,
    p_username VARCHAR(30),
    p_display_name VARCHAR(100)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_invitation RECORD;
    v_user_email TEXT;
    v_email_confirmed BOOLEAN;
    v_existing_profile UUID;
BEGIN
    -- 1. Check if user already has a profile
    SELECT id INTO v_existing_profile FROM profiles WHERE id = p_user_id;
    IF v_existing_profile IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'User already has a profile');
    END IF;

    -- 2. Read email and verification status from auth.users
    SELECT email, (email_confirmed_at IS NOT NULL) INTO v_user_email, v_email_confirmed
    FROM auth.users
    WHERE id = p_user_id;

    IF v_user_email IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'User not found');
    END IF;

    IF NOT v_email_confirmed THEN
        RETURN jsonb_build_object('success', false, 'error', 'Email not verified');
    END IF;

    -- 3. Lock and fetch invitation row
    SELECT * INTO v_invitation
    FROM invitations
    WHERE token_hash = p_token_hash
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid invitation');
    END IF;

    -- 4. Validate invitation status
    IF v_invitation.used_at IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invitation has already been used');
    END IF;

    IF v_invitation.revoked_at IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invitation has been revoked');
    END IF;

    IF v_invitation.expires_at < NOW() THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invitation has expired');
    END IF;

    -- 5. Check email restriction if specified (case-insensitive)
    IF v_invitation.email IS NOT NULL AND LOWER(v_invitation.email) <> LOWER(v_user_email) THEN
        RETURN jsonb_build_object('success', false, 'error', 'This invitation is for a different email address');
    END IF;

    -- 6. Attempt profile creation (username conflict rolls back transaction without consuming invitation)
    BEGIN
        INSERT INTO profiles (id, username, display_name, role, account_status)
        VALUES (p_user_id, p_username, p_display_name, 'member', 'active');
    EXCEPTION WHEN unique_violation THEN
        RETURN jsonb_build_object('success', false, 'error', 'Username is already taken');
    END;

    -- 7. Mark invitation as used
    UPDATE invitations
    SET used_at = NOW(), used_by = p_user_id
    WHERE id = v_invitation.id;

    -- 8. Write audit log entry
    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (
        p_user_id,
        'redeem_invitation',
        'invitation',
        v_invitation.id,
        jsonb_build_object('username', p_username, 'email', v_user_email)
    );

    RETURN jsonb_build_object('success', true);
END;
$$;
