-- ============================================================================
-- 022_fix_idea_status_transition.sql
-- Fix transition rule: pending cannot transition directly to archived
-- ============================================================================

CREATE OR REPLACE FUNCTION enforce_idea_status_transition()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;

    -- 1. pending -> approved or rejected only (NOT archived)
    IF OLD.status = 'pending' AND NEW.status NOT IN ('approved', 'rejected') THEN
        RAISE EXCEPTION 'Invalid status transition from pending to %', NEW.status;
    END IF;

    -- 2. approved -> archived
    IF OLD.status = 'approved' AND NEW.status NOT IN ('archived') THEN
        RAISE EXCEPTION 'Invalid status transition from approved to %', NEW.status;
    END IF;

    -- 3. rejected -> pending (author edit)
    IF OLD.status = 'rejected' AND NEW.status NOT IN ('pending') THEN
        RAISE EXCEPTION 'Invalid status transition from rejected to %', NEW.status;
    END IF;

    -- 4. archived -> terminal
    IF OLD.status = 'archived' THEN
        RAISE EXCEPTION 'Archived ideas are final and cannot be modified';
    END IF;

    RETURN NEW;
END;
$$;
