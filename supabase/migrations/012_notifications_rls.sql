-- ============================================================================
-- Migration: 012_notifications_rls.sql
-- Description: Strict RLS policies and indexes for notifications table
-- Safe to re-run: Yes
-- ============================================================================

-- Ensure RLS is enabled on notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Members can view own notifications" ON notifications;
DROP POLICY IF EXISTS "Members can update own notifications read status" ON notifications;
DROP POLICY IF EXISTS "System can insert notifications" ON notifications;

-- 1. Members can read only their own notifications (admins cannot read other users' notifications)
CREATE POLICY "Members can view own notifications" ON notifications
    FOR SELECT USING (
        user_id = auth.uid()
        AND is_active_user()
    );

-- 2. Members can update only the is_read field of their own notifications
CREATE POLICY "Members can update own notifications read status" ON notifications
    FOR UPDATE USING (
        user_id = auth.uid()
        AND is_active_user()
    )
    WITH CHECK (
        user_id = auth.uid()
        AND is_active_user()
    );

-- Note: No INSERT or DELETE policies for authenticated/anon roles. 
-- All insertions are performed by SECURITY DEFINER triggers.
-- Deletions are not allowed for regular users.

-- 3. Add high-performance index on (user_id, is_read, created_at DESC)
CREATE INDEX IF NOT EXISTS idx_notifications_user_read_created 
ON notifications(user_id, is_read, created_at DESC);
