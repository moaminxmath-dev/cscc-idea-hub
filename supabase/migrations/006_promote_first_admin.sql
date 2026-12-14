-- ============================================================================
-- Migration: 006_promote_first_admin.sql
-- Description: Commented statement to promote a given email to admin role
-- Safe to re-run: Yes (does nothing if email/user does not exist)
-- ============================================================================

/*
-- UNCOMMENT AND EDIT THE EMAIL BELOW TO PROMOTE THE FIRST ADMIN:
DO $$
DECLARE
    target_email TEXT := 'admin@example.com';
    target_user_id UUID;
BEGIN
    SELECT id INTO target_user_id
    FROM auth.users
    WHERE email = target_email;

    IF target_user_id IS NOT NULL THEN
        INSERT INTO profiles (id, username, display_name, role, account_status)
        VALUES (target_user_id, 'admin', 'System Admin', 'admin', 'active')
        ON CONFLICT (id) DO UPDATE
        SET role = 'admin', account_status = 'active';
        
        RAISE NOTICE 'Successfully promoted % to admin', target_email;
    ELSE
        RAISE NOTICE 'No auth user found with email %', target_email;
    END IF;
END $$;
*/
