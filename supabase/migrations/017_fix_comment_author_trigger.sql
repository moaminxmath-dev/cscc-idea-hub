-- ============================================================================
-- Migration: 017_fix_comment_author_trigger.sql
-- Description: Fix comment trigger to not overwrite author_id (RLS already enforces it)
-- Safe to re-run: Yes
-- ============================================================================

CREATE OR REPLACE FUNCTION enforce_comment_business_rules()
RETURNS TRIGGER AS $$
DECLARE
    is_admin BOOLEAN;
BEGIN
    SELECT (role = 'admin') INTO is_admin FROM profiles WHERE id = auth.uid();

    IF TG_OP = 'INSERT' THEN
        -- Do NOT set author_id here - RLS policy already enforces author_id = auth.uid()
        -- Setting it in a SECURITY DEFINER trigger would overwrite with function owner's UID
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
