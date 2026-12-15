-- ============================================================================
-- Migration: 008_ideas_enhancements.sql
-- Description: Idea management views, archive-and-replace function, constraints, and triggers
-- Safe to re-run: Yes
-- ============================================================================

-- 1. Length constraints on ideas table
ALTER TABLE ideas DROP CONSTRAINT IF EXISTS check_idea_title_length;
ALTER TABLE ideas ADD CONSTRAINT check_idea_title_length CHECK (char_length(title) >= 5 AND char_length(title) <= 120);

ALTER TABLE ideas DROP CONSTRAINT IF EXISTS check_idea_description_length;
ALTER TABLE ideas ADD CONSTRAINT check_idea_description_length CHECK (char_length(description) >= 20 AND char_length(description) <= 5000);


-- 2. Public idea feed view (exposing only safe author profile fields, category, and score)
DROP VIEW IF EXISTS public_idea_feed;
CREATE VIEW public_idea_feed AS
SELECT 
    i.id,
    i.title,
    i.description,
    i.category_id,
    c.name AS category_name,
    i.author_id,
    p.username AS author_username,
    p.display_name AS author_display_name,
    p.avatar_url AS author_avatar_url,
    i.status,
    i.is_featured,
    i.previous_idea_id,
    i.created_at,
    i.updated_at,
    COALESCE(s.score, 0) AS score,
    COALESCE(s.upvotes, 0) AS upvotes,
    COALESCE(s.downvotes, 0) AS downvotes
FROM ideas i
JOIN categories c ON i.category_id = c.id
JOIN profiles p ON i.author_id = p.id
LEFT JOIN public_idea_scores s ON i.id = s.idea_id
WHERE i.status = 'approved' AND i.deleted_at IS NULL;


-- 3. Function to archive approved idea and create a new pending version (single atomic transaction)
CREATE OR REPLACE FUNCTION archive_and_replace_idea(
    p_idea_id UUID,
    p_title VARCHAR(120),
    p_description TEXT,
    p_category_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_old_idea RECORD;
    v_new_id UUID;
    v_category_active BOOLEAN;
BEGIN
    -- Check if category is active
    SELECT is_active INTO v_category_active FROM categories WHERE id = p_category_id;
    IF NOT FOUND OR NOT v_category_active THEN
        RAISE EXCEPTION 'Invalid or inactive category';
    END IF;

    -- Lock old idea row (prevents concurrent edits/races)
    SELECT * INTO v_old_idea
    FROM ideas
    WHERE id = p_idea_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Idea not found';
    END IF;

    -- Verify author is current user, status is approved, not deleted
    IF v_old_idea.author_id <> auth.uid() THEN
        RAISE EXCEPTION 'Unauthorized: you are not the author of this idea';
    END IF;

    IF v_old_idea.status <> 'approved' OR v_old_idea.deleted_at IS NOT NULL THEN
        RAISE EXCEPTION 'Only approved and non-deleted ideas can be edited via new-version flow';
    END IF;

    -- Archive old idea
    UPDATE ideas
    SET status = 'archived', is_featured = FALSE, updated_at = NOW()
    WHERE id = p_idea_id;

    -- Insert new pending idea linked via previous_idea_id
    INSERT INTO ideas (author_id, category_id, title, description, status, previous_idea_id)
    VALUES (auth.uid(), p_category_id, p_title, p_description, 'pending', p_idea_id)
    RETURNING id INTO v_new_id;

    -- Write audit log
    INSERT INTO audit_log (actor_id, action, target_type, target_id, details)
    VALUES (
        auth.uid(),
        'archive_and_replace_idea',
        'idea',
        p_idea_id,
        jsonb_build_object('new_idea_id', v_new_id, 'old_idea_id', p_idea_id)
    );


    RETURN v_new_id;
END;
$$;


-- 4. Trigger to block mass assignment and enforce business rules on ideas
CREATE OR REPLACE FUNCTION enforce_idea_business_rules()
RETURNS TRIGGER AS $$
DECLARE
    is_admin BOOLEAN;
BEGIN
    SELECT (role = 'admin') INTO is_admin FROM profiles WHERE id = auth.uid();

    IF TG_OP = 'INSERT' THEN
        -- Force system defaults on insert
        NEW.author_id := auth.uid();
        NEW.status := 'pending';
        NEW.is_featured := FALSE;
        NEW.rejection_reason := NULL;
        NEW.deleted_at := NULL;
        NEW.previous_idea_id := NULL;
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        -- If not admin, block modification of system-controlled columns
        IF NOT COALESCE(is_admin, FALSE) THEN
            NEW.author_id := OLD.author_id;
            NEW.is_featured := OLD.is_featured;
            NEW.deleted_at := OLD.deleted_at;
            NEW.previous_idea_id := OLD.previous_idea_id;

            -- If rejected idea returns to pending, clear rejection_reason
            IF OLD.status = 'rejected' AND NEW.status = 'pending' THEN
                NEW.rejection_reason := NULL;
            ELSE
                NEW.status := OLD.status;
                NEW.rejection_reason := OLD.rejection_reason;
            END IF;
        ELSE
            -- Admin actions
            IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
                NEW.is_featured := FALSE; -- Clear featured on soft delete
            END IF;
        END IF;

        RETURN NEW;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_enforce_idea_rules ON ideas;
CREATE TRIGGER trigger_enforce_idea_rules
    BEFORE INSERT OR UPDATE ON ideas
    FOR EACH ROW EXECUTE FUNCTION enforce_idea_business_rules();

