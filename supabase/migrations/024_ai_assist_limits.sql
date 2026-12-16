-- ============================================================================
-- 024_ai_assist_limits.sql
-- Daily rate limiting for AI writing assistance per user
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_assist_usage (
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
    count INT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, usage_date)
);

ALTER TABLE ai_assist_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own usage" ON ai_assist_usage;
CREATE POLICY "Users can view own usage" ON ai_assist_usage
    FOR SELECT TO authenticated
    USING (user_id = auth.uid());

-- Atomic check and increment function
CREATE OR REPLACE FUNCTION check_and_increment_ai_assist(
    p_user_id UUID,
    p_limit INT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_current INT;
    v_today DATE := CURRENT_DATE;
BEGIN
    INSERT INTO ai_assist_usage (user_id, usage_date, count)
    VALUES (p_user_id, v_today, 0)
    ON CONFLICT (user_id, usage_date) DO NOTHING;

    -- Lock row for update
    SELECT count INTO v_current
    FROM ai_assist_usage
    WHERE user_id = p_user_id AND usage_date = v_today
    FOR UPDATE;

    IF v_current >= p_limit THEN
        RETURN FALSE;
    END IF;

    UPDATE ai_assist_usage
    SET count = count + 1
    WHERE user_id = p_user_id AND usage_date = v_today;

    RETURN TRUE;
END;
$$;

REVOKE EXECUTE ON FUNCTION check_and_increment_ai_assist FROM PUBLIC, ANON;
GRANT EXECUTE ON FUNCTION check_and_increment_ai_assist TO AUTHENTICATED;
