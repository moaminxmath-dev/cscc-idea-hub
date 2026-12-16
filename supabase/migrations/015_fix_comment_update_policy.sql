-- ============================================================================
-- Migration: 015_fix_comment_update_policy.sql
-- Description: Drop conflicting old comment policies and set correct update RLS
-- Safe to re-run: Yes
-- ============================================================================

DROP POLICY IF EXISTS "Authors can update own comments" ON comments;
DROP POLICY IF EXISTS "Authors and admins can update comments" ON comments;

CREATE POLICY "Authors and admins can update comments" ON comments
    FOR UPDATE USING (
        (author_id = auth.uid() AND is_active_user() AND deleted_at IS NULL)
        OR is_admin_user()
    )
    WITH CHECK (
        (author_id = auth.uid() AND is_active_user())
        OR is_admin_user()
    );
