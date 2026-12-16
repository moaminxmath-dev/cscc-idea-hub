-- ============================================================================
-- Migration: 014_fix_idea_insert_trigger.sql
-- Description: Preserve explicitly provided author_id on insert, fallback to auth.uid() only if null
-- Safe to re-run: Yes
-- ============================================================================

CREATE OR REPLACE FUNCTION enforce_idea_business_rules()
RETURNS TRIGGER AS $$
DECLARE
    is_admin BOOLEAN;
BEGIN
    SELECT (role = 'admin') INTO is_admin FROM profiles WHERE id = auth.uid();

    IF TG_OP = 'INSERT' THEN
        -- Force system defaults on insert
        IF NEW.author_id IS NULL THEN
            NEW.author_id := COALESCE(auth.uid(), NEW.author_id);
        END IF;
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
