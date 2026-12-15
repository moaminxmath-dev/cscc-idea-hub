-- ============================================================================
-- Migration: 009_rls_ideas.sql
-- Description: RLS policies for ideas management
-- Safe to re-run: Yes
-- ============================================================================

DROP POLICY IF EXISTS "Public can view approved ideas" ON ideas;
DROP POLICY IF EXISTS "Authors can view own ideas" ON ideas;
DROP POLICY IF EXISTS "Active members can create ideas" ON ideas;
DROP POLICY IF EXISTS "Authors can update pending/rejected ideas" ON ideas;
DROP POLICY IF EXISTS "Admins can manage ideas" ON ideas;

-- 1. SELECT: Public sees approved non-deleted ideas; authors see their own ideas (including pending/rejected/archived); admins see all non-deleted or soft-deleted
CREATE POLICY "Public can view approved ideas" ON ideas
    FOR SELECT USING (
        (status = 'approved' AND deleted_at IS NULL)
        OR author_id = auth.uid()
        OR is_admin_user()
    );

-- 2. INSERT: Active members with active profile can create ideas
CREATE POLICY "Active members can create ideas" ON ideas
    FOR INSERT WITH CHECK (
        author_id = auth.uid()
        AND is_active_user()
    );

-- 3. UPDATE: Authors can update pending or rejected ideas (archived ideas cannot be edited)
CREATE POLICY "Authors can update pending/rejected ideas" ON ideas
    FOR UPDATE USING (
        author_id = auth.uid()
        AND is_active_user()
        AND status IN ('pending', 'rejected')
        And deleted_at IS NULL
    );

-- 4. DELETE / ADMIN: Admins can manage all ideas
CREATE POLICY "Admins can manage ideas" ON ideas
    FOR ALL USING (is_admin_user());
