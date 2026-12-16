-- ============================================================================
-- Migration: 011_votes_comments_rls.sql
-- Description: RLS policies for votes and comments, plus public comment views
-- Safe to re-run: Yes
-- ============================================================================

-- VOTES RLS
DROP POLICY IF EXISTS "Members can view own votes" ON votes;
DROP POLICY IF EXISTS "Active members can vote on approved ideas except own" ON votes;
DROP POLICY IF EXISTS "Members can modify own votes" ON votes;
DROP POLICY IF EXISTS "Members can delete own votes" ON votes;
DROP POLICY IF EXISTS "Admins can manage all votes" ON votes;

CREATE POLICY "Members can view own votes" ON votes
    FOR SELECT USING (user_id = auth.uid() OR is_admin_user());

CREATE POLICY "Active members can vote on approved ideas except own" ON votes
    FOR INSERT WITH CHECK (
        user_id = auth.uid()
        AND is_active_user()
        AND EXISTS (
            SELECT 1 FROM ideas
            WHERE ideas.id = idea_id
              AND ideas.status = 'approved'
              AND ideas.author_id <> auth.uid()
              AND ideas.deleted_at IS NULL
        )
    );

CREATE POLICY "Members can modify own votes" ON votes
    FOR UPDATE USING (user_id = auth.uid() AND is_active_user())
    WITH CHECK (
        user_id = auth.uid()
        AND is_active_user()
        AND vote_value IN (-1, 1)
        AND EXISTS (
            SELECT 1 FROM ideas
            WHERE ideas.id = idea_id
              AND ideas.status = 'approved'
              AND ideas.author_id <> auth.uid()
              AND ideas.deleted_at IS NULL
        )
    );

CREATE POLICY "Members can delete own votes" ON votes
    FOR DELETE USING (
        user_id = auth.uid()
        AND is_active_user()
        AND EXISTS (
            SELECT 1 FROM ideas
            WHERE ideas.id = idea_id
              AND ideas.status = 'approved'
              AND ideas.deleted_at IS NULL
        )
    );

CREATE POLICY "Admins can manage all votes" ON votes
    FOR ALL USING (is_admin_user());


-- COMMENTS RLS & View
DROP POLICY IF EXISTS "Anyone can view comments on approved ideas" ON comments;
DROP POLICY IF EXISTS "Active members can create comments" ON comments;
DROP POLICY IF EXISTS "Authors can update own comments" ON comments;
DROP POLICY IF EXISTS "Authors and admins can update comments" ON comments;
DROP POLICY IF EXISTS "Admins can manage comments" ON comments;

CREATE POLICY "Anyone can view comments on approved ideas" ON comments
    FOR SELECT USING (
        deleted_at IS NULL AND EXISTS (
            SELECT 1 FROM ideas
            WHERE ideas.id = comments.idea_id
              AND (ideas.status = 'approved' OR ideas.author_id = auth.uid() OR is_admin_user())
              AND ideas.deleted_at IS NULL
        )
    );

CREATE POLICY "Active members can create comments" ON comments
    FOR INSERT WITH CHECK (
        author_id = auth.uid()
        AND is_active_user()
        AND EXISTS (
            SELECT 1 FROM ideas
            WHERE ideas.id = idea_id
              AND ideas.status = 'approved'
              AND ideas.deleted_at IS NULL
        )
    );

CREATE POLICY "Authors and admins can update comments" ON comments
    FOR UPDATE USING (
        (author_id = auth.uid() AND is_active_user())
        OR is_admin_user()
    )
    WITH CHECK (
        (author_id = auth.uid() AND is_active_user())
        OR is_admin_user()
    );

CREATE POLICY "Admins can manage comments" ON comments
    FOR ALL USING (is_admin_user());


-- Public comment read view with restricted author names
DROP VIEW IF EXISTS public_comments_view;
CREATE VIEW public_comments_view AS
SELECT 
    c.id,
    c.idea_id,
    c.content,
    c.created_at,
    c.edited_at,
    c.author_id,
    p.username AS author_username,
    p.display_name AS author_display_name
FROM comments c
JOIN profiles p ON c.author_id = p.id
JOIN ideas i ON c.idea_id = i.id
WHERE c.deleted_at IS NULL 
  AND i.status = 'approved' 
  AND i.deleted_at IS NULL;


