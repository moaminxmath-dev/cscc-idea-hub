-- ============================================================================
-- 020_admin_rls.sql
-- Admin-only RLS policies for moderation tables, account_actions, and audit_log
-- ============================================================================

-- Ensure RLS enabled
ALTER TABLE moderation_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- moderation_policies: admin only
DROP POLICY IF EXISTS "Admins can manage moderation policies" ON moderation_policies;
CREATE POLICY "Admins can manage moderation policies" ON moderation_policies
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'));

-- moderation_reviews: admin only
DROP POLICY IF EXISTS "Admins can manage moderation reviews" ON moderation_reviews;
CREATE POLICY "Admins can manage moderation reviews" ON moderation_reviews
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'));

-- account_actions: admin only
DROP POLICY IF EXISTS "Admins can manage account actions" ON account_actions;
CREATE POLICY "Admins can manage account actions" ON account_actions
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'));

-- audit_log: admin only select/insert (insert-only via app/RPC)
DROP POLICY IF EXISTS "Admins can view audit log" ON audit_log;
CREATE POLICY "Admins can view audit log" ON audit_log
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND account_status = 'active'));

DROP POLICY IF EXISTS "System can insert audit log" ON audit_log;
CREATE POLICY "System can insert audit log" ON audit_log
    FOR INSERT TO authenticated
    WITH CHECK (TRUE);

-- Index for audit log sorting/pagination
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at DESC);
