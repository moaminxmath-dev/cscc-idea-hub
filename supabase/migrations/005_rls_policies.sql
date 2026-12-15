-- ============================================================================
-- Migration: 005_rls_policies.sql (Part 1)
-- Description: RLS helper functions and policies for profiles, categories, ideas, votes, comments
-- Safe to re-run: Yes
-- ============================================================================

CREATE OR REPLACE FUNCTION is_active_user()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND account_status = 'active'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles
        WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- PROFILES
DROP POLICY IF EXISTS "Public can view basic profile info" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON profiles;

CREATE POLICY "Public can view basic profile info" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (id = auth.uid() AND is_active_user());
CREATE POLICY "Admins can manage all profiles" ON profiles FOR ALL USING (is_admin_user());

-- CATEGORIES
DROP POLICY IF EXISTS "Anyone can view active categories" ON categories;
DROP POLICY IF EXISTS "Admins can manage categories" ON categories;

CREATE POLICY "Anyone can view active categories" ON categories FOR SELECT USING (is_active = true OR is_admin_user());
CREATE POLICY "Admins can manage categories" ON categories FOR ALL USING (is_admin_user());

-- IDEAS
DROP POLICY IF EXISTS "Public can view approved ideas" ON ideas;
DROP POLICY IF EXISTS "Authors can view own ideas" ON ideas;
DROP POLICY IF EXISTS "Active members can create ideas" ON ideas;
DROP POLICY IF EXISTS "Authors can update pending/rejected ideas" ON ideas;
DROP POLICY IF EXISTS "Admins can manage ideas" ON ideas;

CREATE POLICY "Public can view approved ideas" ON ideas FOR SELECT USING (status = 'approved' AND deleted_at IS NULL);
CREATE POLICY "Authors can view own ideas" ON ideas FOR SELECT USING (author_id = auth.uid());
CREATE POLICY "Active members can create ideas" ON ideas FOR INSERT WITH CHECK (author_id = auth.uid() AND is_active_user());
CREATE POLICY "Authors can update pending/rejected ideas" ON ideas FOR UPDATE USING (author_id = auth.uid() AND is_active_user() AND status IN ('pending', 'rejected') AND deleted_at IS NULL);
CREATE POLICY "Admins can manage ideas" ON ideas FOR ALL USING (is_admin_user());

-- VOTES
DROP POLICY IF EXISTS "Members can view own votes" ON votes;
DROP POLICY IF EXISTS "Active members can vote on approved ideas except own" ON votes;
DROP POLICY IF EXISTS "Members can modify own votes" ON votes;
DROP POLICY IF EXISTS "Members can delete own votes" ON votes;
DROP POLICY IF EXISTS "Admins can manage all votes" ON votes;

CREATE POLICY "Members can view own votes" ON votes FOR SELECT USING (user_id = auth.uid() OR is_admin_user());
CREATE POLICY "Active members can vote on approved ideas except own" ON votes FOR INSERT WITH CHECK (
    user_id = auth.uid() AND is_active_user() AND EXISTS (
        SELECT 1 FROM ideas WHERE ideas.id = idea_id AND ideas.status = 'approved' AND ideas.author_id <> auth.uid() AND ideas.deleted_at IS NULL
    )
);
CREATE POLICY "Members can modify own votes" ON votes FOR UPDATE USING (user_id = auth.uid() AND is_active_user());
CREATE POLICY "Members can delete own votes" ON votes FOR DELETE USING (user_id = auth.uid() AND is_active_user());
CREATE POLICY "Admins can manage all votes" ON votes FOR ALL USING (is_admin_user());

CREATE OR REPLACE VIEW public_idea_scores AS
SELECT idea_id, COALESCE(SUM(vote_value), 0) AS score, COUNT(*) FILTER (WHERE vote_value = 1) AS upvotes, COUNT(*) FILTER (WHERE vote_value = -1) AS downvotes
FROM votes GROUP BY idea_id;

-- COMMENTS
DROP POLICY IF EXISTS "Anyone can view comments on approved ideas" ON comments;
DROP POLICY IF EXISTS "Active members can create comments" ON comments;
DROP POLICY IF EXISTS "Authors can update own comments" ON comments;
DROP POLICY IF EXISTS "Admins can manage comments" ON comments;

CREATE POLICY "Anyone can view comments on approved ideas" ON comments FOR SELECT USING (
    deleted_at IS NULL AND EXISTS (
        SELECT 1 FROM ideas WHERE ideas.id = comments.idea_id AND (ideas.status = 'approved' OR ideas.author_id = auth.uid() OR is_admin_user())
    )
);
CREATE POLICY "Active members can create comments" ON comments FOR INSERT WITH CHECK (
    author_id = auth.uid() AND is_active_user() AND EXISTS (
        SELECT 1 FROM ideas WHERE ideas.id = idea_id AND ideas.status = 'approved' AND ideas.deleted_at IS NULL
    )
);
CREATE POLICY "Authors can update own comments" ON comments FOR UPDATE USING (author_id = auth.uid() AND is_active_user() AND deleted_at IS NULL);
CREATE POLICY "Admins can manage comments" ON comments FOR ALL USING (is_admin_user());

-- INVITATIONS
DROP POLICY IF EXISTS "Admins can manage invitations" ON invitations;
CREATE POLICY "Admins can manage invitations" ON invitations FOR ALL USING (is_admin_user());

-- MODERATION POLICIES & REVIEWS
DROP POLICY IF EXISTS "Admins can manage moderation policies" ON moderation_policies;
CREATE POLICY "Admins can manage moderation policies" ON moderation_policies FOR ALL USING (is_admin_user());

DROP POLICY IF EXISTS "Admins can manage moderation reviews" ON moderation_reviews;
CREATE POLICY "Admins can manage moderation reviews" ON moderation_reviews FOR ALL USING (is_admin_user());

-- ACCOUNT ACTIONS
DROP POLICY IF EXISTS "Admins can manage account actions" ON account_actions;
CREATE POLICY "Admins can manage account actions" ON account_actions FOR ALL USING (is_admin_user());

-- NOTIFICATIONS
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
DROP POLICY IF EXISTS "Admins can manage notifications" ON notifications;

CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Admins can manage notifications" ON notifications FOR ALL USING (is_admin_user());

-- AUDIT LOG
DROP POLICY IF EXISTS "Admins can view audit log" ON audit_log;
DROP POLICY IF EXISTS "Admins can insert audit log" ON audit_log;

CREATE POLICY "Admins can view audit log" ON audit_log FOR SELECT USING (is_admin_user());
CREATE POLICY "Admins can insert audit log" ON audit_log FOR INSERT WITH CHECK (is_admin_user());

