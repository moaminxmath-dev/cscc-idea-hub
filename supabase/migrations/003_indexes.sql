-- ============================================================================
-- Migration: 003_indexes.sql
-- Description: Create unique indexes, foreign key indexes, and performance indexes
-- Safe to re-run: Yes (uses CREATE INDEX IF NOT EXISTS)
-- ============================================================================

-- Case-insensitive unique index on profiles.username
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower ON profiles (lower(username));

-- Partial unique index ensuring at most one active moderation policy
CREATE UNIQUE INDEX IF NOT EXISTS idx_active_moderation_policy ON moderation_policies (is_active) WHERE is_active = TRUE;

-- Foreign key indexes for performance
CREATE INDEX IF NOT EXISTS idx_ideas_author_id ON ideas (author_id);
CREATE INDEX IF NOT EXISTS idx_ideas_category_id ON ideas (category_id);
CREATE INDEX IF NOT EXISTS idx_ideas_status ON ideas (status);
CREATE INDEX IF NOT EXISTS idx_ideas_created_at ON ideas (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_votes_user_id ON votes (user_id);
CREATE INDEX IF NOT EXISTS idx_votes_idea_id ON votes (idea_id);

CREATE INDEX IF NOT EXISTS idx_comments_idea_id ON comments (idea_id);
CREATE INDEX IF NOT EXISTS idx_comments_author_id ON comments (author_id);

CREATE INDEX IF NOT EXISTS idx_invitations_token_hash ON invitations (token_hash);
CREATE INDEX IF NOT EXISTS idx_invitations_email ON invitations (email);

CREATE INDEX IF NOT EXISTS idx_moderation_reviews_idea_id ON moderation_reviews (idea_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON audit_log (actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log (created_at DESC);
