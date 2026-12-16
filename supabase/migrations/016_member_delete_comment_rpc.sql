-- ============================================================================
-- Migration: 016_member_delete_comment_rpc.sql
-- Description: SECURITY DEFINER function for members to soft-delete own comments
-- Safe to re-run: Yes
-- ============================================================================

CREATE OR REPLACE FUNCTION member_delete_comment(p_comment_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_comment RECORD;
    v_active BOOLEAN;
BEGIN
    SELECT is_active_user() INTO v_active;
    IF NOT COALESCE(v_active, FALSE) THEN
        RETURN jsonb_build_object('success', false, 'error', 'Unauthorized or inactive user');
    END IF;

    SELECT * INTO v_comment FROM comments WHERE id = p_comment_id FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Comment not found');
    END IF;

    IF v_comment.author_id <> auth.uid() THEN
        RETURN jsonb_build_object('success', false, 'error', 'Unauthorized: you are not the author');
    END IF;

    IF v_comment.deleted_at IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Comment is already deleted');
    END IF;

    UPDATE comments SET deleted_at = NOW() WHERE id = p_comment_id;

    RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION member_delete_comment(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION member_delete_comment(UUID) TO authenticated;
