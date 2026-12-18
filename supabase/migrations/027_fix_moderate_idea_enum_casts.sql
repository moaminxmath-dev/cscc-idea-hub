-- Migration: 027_fix_moderate_idea_enum_casts.sql
-- Description: Fix enum casts in moderate_idea - review_status needs explicit cast, and map decision/recommendation correctly
-- Safe to re-run: Yes

DROP FUNCTION IF EXISTS moderate_idea(UUID, TEXT, TEXT, TEXT);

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
    v_ai_recommendation moderation_recommendation;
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

    SELECT id, ai_recommendation INTO v_review_id, v_ai_recommendation 
    FROM moderation_reviews WHERE idea_id = p_idea_id ORDER BY created_at DESC LIMIT 1;
    IF FOUND THEN
        UPDATE moderation_reviews
        SET review_status = CASE 
            WHEN p_decision = 'approved' AND v_ai_recommendation = 'approve' THEN 'confirmed'::review_status
            WHEN p_decision = 'rejected' AND v_ai_recommendation = 'reject' THEN 'confirmed'::review_status
            ELSE 'overridden'::review_status
        END,
        final_decision = p_decision::idea_status,
        decided_by = v_admin_id, decided_at = NOW(), admin_note = p_reason
        WHERE id = v_review_id;
    END IF;

    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (v_admin_id, 'moderate_idea', 'idea', p_idea_id, jsonb_build_object('decision', p_decision, 'reason', p_reason, 'reject_reason', p_reject_reason));
END;
$$;

REVOKE EXECUTE ON FUNCTION moderate_idea FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION moderate_idea TO AUTHENTICATED;
