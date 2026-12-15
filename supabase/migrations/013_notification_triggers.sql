-- ============================================================================
-- Migration: 013_notification_triggers.sql
-- Description: SECURITY DEFINER triggers for automated in-app notifications
-- Safe to re-run: Yes
-- ============================================================================

-- Function to handle idea status changes (approved, rejected, archived)
CREATE OR REPLACE FUNCTION handle_idea_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_msg TEXT;
    v_admin_id UUID;
BEGIN
    -- Only trigger when status changes
    IF TG_OP = 'UPDATE' AND OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;

    -- 1. Idea Approved
    IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM 'approved') THEN
        -- Do not notify if author caused the change themselves
        IF NEW.author_id <> COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::UUID) THEN
            INSERT INTO notifications (user_id, type, message, related_idea_id, is_read)
            VALUES (
                NEW.author_id,
                'idea_approved',
                'Your idea "' || NEW.title || '" has been approved!',
                NEW.id,
                FALSE
            );
        END IF;
    END IF;

    -- 2. Idea Rejected
    IF NEW.status = 'rejected' AND (OLD.status IS DISTINCT FROM 'rejected') THEN
        IF NEW.author_id <> COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::UUID) THEN
            v_msg := 'Your idea "' || NEW.title || '" was rejected.';
            IF NEW.rejection_reason IS NOT NULL AND TRIM(NEW.rejection_reason) <> '' THEN
                v_msg := v_msg || ' Reason: ' || NEW.rejection_reason;
            END IF;
            INSERT INTO notifications (user_id, type, message, related_idea_id, is_read)
            VALUES (
                NEW.author_id,
                'idea_rejected',
                v_msg,
                NEW.id,
                FALSE
            );
        END IF;
    END IF;

    -- 3. Idea Archived by Admin
    IF NEW.status = 'archived' AND (OLD.status IS DISTINCT FROM 'archived') THEN
        -- Check if archived by an admin (or system action)
        IF NEW.author_id <> COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::UUID) THEN
            INSERT INTO notifications (user_id, type, message, related_idea_id, is_read)
            VALUES (
                NEW.author_id,
                'idea_archived',
                'Your idea "' || NEW.title || '" has been archived by an administrator.',
                NEW.id,
                FALSE
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trigger_idea_notification ON ideas;
CREATE TRIGGER trigger_idea_notification
    AFTER UPDATE ON ideas
    FOR EACH ROW EXECUTE FUNCTION handle_idea_notification();


-- Function to handle comment inserts
CREATE OR REPLACE FUNCTION handle_comment_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_idea_author UUID;
    v_idea_title TEXT;
BEGIN
    -- Get idea author and title
    SELECT author_id, title INTO v_idea_author, v_idea_title
    FROM ideas
    WHERE id = NEW.idea_id AND deleted_at IS NULL;

    IF FOUND THEN
        -- Do not notify if the commenter is the author of the idea (no self-comments)
        IF v_idea_author <> NEW.author_id THEN
            INSERT INTO notifications (user_id, type, message, related_idea_id, is_read)
            VALUES (
                v_idea_author,
                'new_comment',
                'Someone commented on your idea "' || v_idea_title || '".',
                NEW.idea_id,
                FALSE
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trigger_comment_notification ON comments;
CREATE TRIGGER trigger_comment_notification
    AFTER INSERT ON comments
    FOR EACH ROW EXECUTE FUNCTION handle_comment_notification();
