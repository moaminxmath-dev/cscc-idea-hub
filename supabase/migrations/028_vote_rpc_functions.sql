-- Migration: 028_vote_rpc_functions.sql
-- Description: Add SECURITY DEFINER RPC functions for voting and withdrawing votes to bypass RLS upsert quirks securely
-- Safe to re-run: Yes

CREATE OR REPLACE FUNCTION vote_idea(
    p_idea_id UUID,
    p_vote_value SMALLINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_idea RECORD;
    v_is_active BOOLEAN;
BEGIN
    IF v_user_id IS NULL THEN
        return jsonb_build_object('success', false, 'error', 'Not authenticated');
    END IF;

    -- Check active user
    SELECT (account_status = 'active') INTO v_is_active FROM profiles WHERE id = v_user_id;
    IF NOT COALESCE(v_is_active, FALSE) THEN
        return jsonb_build_object('success', false, 'error', 'Account is suspended or inactive');
    END IF;

    IF p_vote_value NOT IN (-1, 1) THEN
        return jsonb_build_object('success', false, 'error', 'Invalid vote value');
    END IF;

    -- Fetch idea
    SELECT id, status, author_id, deleted_at INTO v_idea
    FROM ideas
    WHERE id = p_idea_id
    FOR UPDATE;

    IF NOT FOUND OR v_idea.deleted_at IS NOT NULL THEN
        return jsonb_build_object('success', false, 'error', 'Idea not found or deleted');
    END IF;

    IF v_idea.status <> 'approved' THEN
        return jsonb_build_object('success', false, 'error', 'Can only vote on approved ideas');
    END IF;

    IF v_idea.author_id = v_user_id THEN
        return jsonb_build_object('success', false, 'error', 'Cannot vote on your own idea');
    END IF;

    -- Upsert vote atomically
    INSERT INTO votes (user_id, idea_id, vote_value, updated_at)
    VALUES (v_user_id, p_idea_id, p_vote_value, NOW())
    ON CONFLICT (user_id, idea_id) 
    DO UPDATE SET vote_value = EXCLUDED.vote_value, updated_at = NOW();

    RETURN jsonb_build_object('success', true);
END;
$$;

CREATE OR REPLACE FUNCTION withdraw_vote(
    p_idea_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_user_id UUID := auth.uid();
BEGIN
    IF v_user_id IS NULL THEN
        return jsonb_build_object('success', false, 'error', 'Not authenticated');
    END IF;

    DELETE FROM votes
    WHERE user_id = v_user_id AND idea_id = p_idea_id;

    RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE EXECUTE ON FUNCTION vote_idea FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION vote_idea TO AUTHENTICATED;
REVOKE EXECUTE ON FUNCTION withdraw_vote FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION withdraw_vote TO AUTHENTICATED;
