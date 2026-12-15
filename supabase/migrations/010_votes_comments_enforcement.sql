-- ============================================================================
-- Migration: 010_votes_comments_enforcement.sql
-- Description: Voting & comments constraints, triggers, and admin removal RPC
-- Safe to re-run: Yes
-- ============================================================================

-- 1. Comments length constraint (char_length(btrim(content)) BETWEEN 1 AND 1000)
ALTER TABLE comments DROP CONSTRAINT IF EXISTS check_comment_content_length;
ALTER TABLE comments ADD CONSTRAINT check_comment_content_length CHECK (char_length(btrim(content)) BETWEEN 1 AND 1000);

-- 2. Add edited_at column to comments if not exists
DO $$ BEGIN
    ALTER TABLE comments ADD COLUMN edited_at TIMESTAMPTZ;
EXCEPTION
    WHEN duplicate_column THEN null;
END $$;


-- 3. Trigger for comments: set edited_at on content change, protect system columns, allow author self-delete
CREATE OR REPLACE FUNCTION enforce_comment_business_rules()
RETURNS TRIGGER AS $$
DECLARE
    is_admin BOOLEAN;
BEGIN
    SELECT (role = 'admin') INTO is_admin FROM profiles WHERE id = auth.uid();

    IF TG_OP = 'INSERT' THEN
        NEW.author_id := auth.uid();
        NEW.deleted_at := NULL;
        NEW.edited_at := NULL;
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        -- If not admin, protect system columns
        IF NOT COALESCE(is_admin, FALSE) THEN
            IF NEW.author_id IS DISTINCT FROM OLD.author_id OR
               NEW.idea_id IS DISTINCT FROM OLD.idea_id OR
               NEW.created_at IS DISTINCT FROM OLD.created_at THEN
                RAISE EXCEPTION 'Unauthorized: cannot modify system columns of comment';
            END IF;

            -- Check if trying to clear deleted_at (undelete blocked)
            IF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
                RAISE EXCEPTION 'Unauthorized: cannot restore deleted comment';
            END IF;

            -- If setting deleted_at for the first time by author
            IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
                IF OLD.author_id <> auth.uid() THEN
                    RAISE EXCEPTION 'Unauthorized: only author can delete comment';
                END IF;
                NEW.content := OLD.content;
                NEW.edited_at := OLD.edited_at;
                RETURN NEW;
            END IF;

            -- Edits allowed only on non-deleted comments by author
            IF OLD.deleted_at IS NOT NULL THEN
                RAISE EXCEPTION 'Cannot edit deleted comment';
            END IF;

            IF OLD.author_id <> auth.uid() THEN
                RAISE EXCEPTION 'Unauthorized: only author can edit comment';
            END IF;

            -- If content changed, update edited_at
            IF NEW.content IS DISTINCT FROM OLD.content THEN
                NEW.edited_at := NOW();
            ELSE
                NEW.edited_at := OLD.edited_at;
            END IF;

            NEW.deleted_at := OLD.deleted_at;
        END IF;

        RETURN NEW;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_enforce_comment_rules ON comments;
CREATE TRIGGER trigger_enforce_comment_rules
    BEFORE INSERT OR UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION enforce_comment_business_rules();


-- 4. Admin comment removal RPC
CREATE OR REPLACE FUNCTION admin_remove_comment(p_comment_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_admin BOOLEAN;
BEGIN
    SELECT (role = 'admin' AND account_status = 'active') INTO v_admin
    FROM profiles
    WHERE id = auth.uid();

    IF NOT COALESCE(v_admin, FALSE) THEN
        RETURN jsonb_build_object('success', false, 'error', 'Unauthorized: Admin privileges required');
    END IF;

    UPDATE comments
    SET deleted_at = NOW()
    WHERE id = p_comment_id AND deleted_at IS NULL;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Comment not found or already deleted');
    END IF;

    INSERT INTO audit_log (actor_id, action, target_type, target_id)
    VALUES (auth.uid(), 'admin_remove_comment', 'comment', p_comment_id);

    RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION admin_remove_comment(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_remove_comment(UUID) TO authenticated;
