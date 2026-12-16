-- ============================================================================
-- 021_enforce_idea_status_transitions.sql
-- Enforce strict status transition rules on ideas table
-- ============================================================================

CREATE OR REPLACE FUNCTION enforce_idea_status_transition()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    -- If status is not changing, allow update
    IF OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;

    -- Enforce valid transitions:
    -- 1. pending -> approved or rejected
    IF OLD.status = 'pending' AND NEW.status NOT IN ('approved', 'rejected', 'archived') THEN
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

    -- 4. archived -> terminal (no transitions allowed out of archived)
    IF OLD.status = 'archived' THEN
        RAISE EXCEPTION 'Archived ideas are final and cannot be modified';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_enforce_idea_status_transition ON ideas;
CREATE TRIGGER trigger_enforce_idea_status_transition
    BEFORE UPDATE ON ideas
    FOR EACH ROW
    EXECUTE FUNCTION enforce_idea_status_transition();
