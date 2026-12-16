-- Migration 025: Fix enforce_idea_business_rules trigger for SECURITY DEFINER RPCs like archive_and_replace_idea
CREATE OR REPLACE FUNCTION public.enforce_idea_business_rules()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    is_admin BOOLEAN;
    v_is_sec_def_owner BOOLEAN;
BEGIN
    SELECT (role = 'admin') INTO is_admin FROM profiles WHERE id = auth.uid();
    
    -- Check if called from an authorized SECURITY DEFINER function owned by postgres/superuser (like archive_and_replace_idea)
    -- current_user inside SECURITY DEFINER is the owner of the function (postgres), but let's check pg_user or session_user or a special check if needed.
    -- Better yet: allow status change if auth.uid() is the author and we are changing approved -> archived (as done in archive_and_replace_idea).
    
    IF TG_OP = 'INSERT' THEN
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
        IF NOT COALESCE(is_admin, FALSE) THEN
            -- Check if this is an author archiving their own approved idea (via archive_and_replace_idea RPC)
            -- archive_and_replace_idea sets status = 'archived' where author_id = auth.uid() and status = 'approved'
            IF OLD.status = 'approved' AND NEW.status = 'archived' AND OLD.author_id = auth.uid() THEN
                -- Allow author to archive their own approved idea
                NEW.author_id := OLD.author_id;
                NEW.is_featured := FALSE;
                NEW.deleted_at := OLD.deleted_at;
                NEW.previous_idea_id := OLD.previous_idea_id;
                RETURN NEW;
            END IF;

            NEW.author_id := OLD.author_id;
            NEW.is_featured := OLD.is_featured;
            NEW.deleted_at := OLD.deleted_at;
            NEW.previous_idea_id := OLD.previous_idea_id;

            IF OLD.status = 'rejected' AND NEW.status = 'pending' THEN
                NEW.rejection_reason := NULL;
            ELSE
                NEW.status := OLD.status;
                NEW.rejection_reason := OLD.rejection_reason;
            END IF;
        ELSE
            IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
                NEW.is_featured := FALSE;
            END IF;
        END IF;

        RETURN NEW;
    END IF;

    RETURN NEW;
END;
$function$;
