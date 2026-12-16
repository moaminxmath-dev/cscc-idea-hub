-- ============================================================================
-- 019_admin_functions.sql
-- Administrative stored functions with SECURITY DEFINER and fixed search_path
-- ============================================================================

-- 1. Moderate Idea RPC
CREATE OR REPLACE FUNCTION moderate_idea(
    p_idea_id UUID,
    p_decision TEXT,
    p_reason TEXT,
    p_reject_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_current_status idea_status;
    v_review_id UUID;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = v_admin_id AND role = 'admin' AND account_status = 'active'
    ) THEN
        RAISE EXCEPTION 'Unauthorized: Caller is not an active admin';
    END IF;

    IF p_decision NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Invalid decision. Must be approved or rejected';
    END IF;

    IF p_decision = 'rejected' AND (p_reject_reason IS NULL OR trim(p_reject_reason) = '') THEN
        RAISE EXCEPTION 'Rejection reason is required when rejecting an idea';
    END IF;

    SELECT status INTO v_current_status
    FROM ideas WHERE id = p_idea_id AND deleted_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Idea not found or deleted';
    END IF;

    IF v_current_status <> 'pending' THEN
        RAISE EXCEPTION 'Only pending ideas can be moderated (current status: %)', v_current_status;
    END IF;

    UPDATE ideas
    SET status = p_decision::idea_status,
        rejection_reason = CASE WHEN p_decision = 'rejected' THEN p_reject_reason ELSE NULL END,
        updated_at = NOW()
    WHERE id = p_idea_id;

    SELECT id INTO v_review_id FROM moderation_reviews WHERE idea_id = p_idea_id ORDER BY created_at DESC LIMIT 1;
    IF FOUND THEN
        UPDATE moderation_reviews
        SET review_status = 'overridden', final_decision = p_decision::moderation_recommendation,
            decided_by = v_admin_id, decided_at = NOW(), admin_note = p_reason
        WHERE id = v_review_id;
    END IF;

    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (v_admin_id, 'moderate_idea', 'idea', p_idea_id, jsonb_build_object('decision', p_decision, 'reason', p_reason, 'reject_reason', p_reject_reason));
END;
$$;

-- 2. Set Featured Idea RPC
CREATE OR REPLACE FUNCTION set_featured_idea(
    p_idea_id UUID,
    p_featured BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_status idea_status;
    v_deleted_at TIMESTAMPTZ;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM profiles WHERE id = v_admin_id AND role = 'admin' AND account_status = 'active'
    ) THEN
        RAISE EXCEPTION 'Unauthorized: Caller is not an active admin';
    END IF;

    SELECT status, deleted_at INTO v_status, v_deleted_at FROM ideas WHERE id = p_idea_id FOR UPDATE;
    IF NOT FOUND OR v_deleted_at IS NOT NULL THEN
        RAISE EXCEPTION 'Idea not found or deleted';
    END IF;

    IF p_featured AND v_status <> 'approved' THEN
        RAISE EXCEPTION 'Only approved ideas can be featured';
    END IF;

    UPDATE ideas SET is_featured = p_featured, updated_at = NOW() WHERE id = p_idea_id;

    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (v_admin_id, 'set_featured', 'idea', p_idea_id, jsonb_build_object('is_featured', p_featured));
END;
$$;

-- 3. Suspend Member RPC
CREATE OR REPLACE FUNCTION suspend_member(
    p_target_id UUID,
    p_reason TEXT,
    p_internal_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_target_role user_role;
    v_target_status account_status;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM profiles WHERE id = v_admin_id AND role = 'admin' AND account_status = 'active'
    ) THEN
        RAISE EXCEPTION 'Unauthorized: Caller is not an active admin';
    END IF;

    IF v_admin_id = p_target_id THEN
        RAISE EXCEPTION 'Administrators cannot suspend themselves';
    END IF;

    SELECT role, account_status INTO v_target_role, v_target_status
    FROM profiles WHERE id = p_target_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Target user not found';
    END IF;

    IF v_target_role = 'admin' THEN
        RAISE EXCEPTION 'Administrators cannot suspend other administrators';
    END IF;

    IF v_target_status = 'suspended' THEN
        RAISE EXCEPTION 'User is already suspended';
    END IF;

    UPDATE profiles SET account_status = 'suspended', updated_at = NOW() WHERE id = p_target_id;

    INSERT INTO account_actions (user_id, admin_id, action, reason)
    VALUES (p_target_id, v_admin_id, 'suspend', p_reason);

    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (v_admin_id, 'suspend_member', 'profile', p_target_id, jsonb_build_object('reason', p_reason, 'internal_note', p_internal_note));
END;
$$;

-- 4. Restore Member RPC
CREATE OR REPLACE FUNCTION restore_member(
    p_target_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
    v_target_status account_status;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM profiles WHERE id = v_admin_id AND role = 'admin' AND account_status = 'active'
    ) THEN
        RAISE EXCEPTION 'Unauthorized: Caller is not an active admin';
    END IF;

    SELECT account_status INTO v_target_status FROM profiles WHERE id = p_target_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Target user not found';
    END IF;

    IF v_target_status <> 'suspended' THEN
        RAISE EXCEPTION 'User is not suspended';
    END IF;

    UPDATE profiles SET account_status = 'active', updated_at = NOW() WHERE id = p_target_id;

    UPDATE account_actions SET reversed_at = NOW() WHERE user_id = p_target_id AND action = 'suspend' AND reversed_at IS NULL;

    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (v_admin_id, 'restore_member', 'profile', p_target_id, '{}'::jsonb);
END;
$$;

-- 5. Admin Soft Delete Idea RPC
CREATE OR REPLACE FUNCTION admin_soft_delete_idea(p_idea_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM profiles WHERE id = v_admin_id AND role = 'admin' AND account_status = 'active'
    ) THEN
        RAISE EXCEPTION 'Unauthorized: Caller is not an active admin';
    END IF;

    UPDATE ideas SET deleted_at = NOW(), is_featured = FALSE, updated_at = NOW() WHERE id = p_idea_id AND deleted_at IS NULL;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Idea not found or already deleted';
    END IF;

    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (v_admin_id, 'admin_delete_idea', 'idea', p_idea_id, '{}'::jsonb);
END;
$$;

-- 6. Admin Soft Delete Comment RPC
CREATE OR REPLACE FUNCTION admin_soft_delete_comment(p_comment_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_admin_id UUID := auth.uid();
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM profiles WHERE id = v_admin_id AND role = 'admin' AND account_status = 'active'
    ) THEN
        RAISE EXCEPTION 'Unauthorized: Caller is not an active admin';
    END IF;

    UPDATE comments SET deleted_at = NOW(), updated_at = NOW() WHERE id = p_comment_id AND deleted_at IS NULL;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comment not found or already deleted';
    END IF;

    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (v_admin_id, 'admin_delete_comment', 'comment', p_comment_id, '{}'::jsonb);
END;
$$;

-- Revoke execute from public/anon, grant authenticated
REVOKE EXECUTE ON FUNCTION moderate_idea FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION moderate_idea TO AUTHENTICATED;
REVOKE EXECUTE ON FUNCTION set_featured_idea FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION set_featured_idea TO AUTHENTICATED;
REVOKE EXECUTE ON FUNCTION suspend_member FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION suspend_member TO AUTHENTICATED;
REVOKE EXECUTE ON FUNCTION restore_member FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION restore_member TO AUTHENTICATED;
REVOKE EXECUTE ON FUNCTION admin_soft_delete_idea FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION admin_soft_delete_idea TO AUTHENTICATED;
REVOKE EXECUTE ON FUNCTION admin_soft_delete_comment FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION admin_soft_delete_comment TO AUTHENTICATED;
