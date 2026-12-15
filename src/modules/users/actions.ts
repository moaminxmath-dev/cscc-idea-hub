'use server';

import { createClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';

/**
 * Update member profile (display name only).
 * Validates display_name: 2–50 characters, trimmed, plain text.
 */
export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Unauthorized' };
  }

  const rawName = formData.get('display_name');
  if (typeof rawName !== 'string') {
    return { success: false, error: 'Invalid display name' };
  }

  const displayName = rawName.trim();
  if (displayName.length < 2 || displayName.length > 50) {
    return { success: false, error: 'Display name must be between 2 and 50 characters' };
  }

  // Enforce DB constraints: role, status, and id are never editable by user
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: displayName, updated_at: new Date().toISOString() })
    .eq('id', user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/settings');
  return { success: true };
}

/**
 * Change password for email/password accounts (rate limited).
 */
export async function changePassword(formData: FormData) {
  const ip = getClientIp(await headers());
  const rateLimitKey = `password-change:${ip}`;
  const limiter = checkRateLimit(rateLimitKey, 3, 60 * 1000); // 3 per minute

  if (!limiter.success) {
    return { success: false, error: 'Too many password change attempts. Please try again later.' };
  }

  const rawPassword = formData.get('new_password');
  if (typeof rawPassword !== 'string' || rawPassword.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters long' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: rawPassword });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

/**
 * Get paginated notifications (20 per page with ID tiebreaker).
 */
export async function getNotifications(page = 1, limit = 20) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { notifications: [], total: 0 };
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, to);

  if (error) {
    console.error('Error fetching notifications:', error);
    return { notifications: [], total: 0 };
  }

  return { notifications: data || [], total: count || 0 };
}

/**
 * Get unread notification count for header badge.
 */
export async function getUnreadCount(): Promise<number> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return 0;
  }

  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('is_read', false);

  if (error) {
    return 0;
  }

  return count || 0;
}

/**
 * Mark a single notification as read.
 */
export async function markNotificationRead(notificationId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Unauthorized' };
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/notifications');
  return { success: true };
}

/**
 * Mark all notifications as read for current user.
 */
export async function markAllNotificationsRead() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: 'Unauthorized' };
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/notifications');
  return { success: true };
}
