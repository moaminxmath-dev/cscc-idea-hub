"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const commentRateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkCommentRateLimit(userId: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const limit = 10;

  const entry = commentRateLimitStore.get(userId);
  if (!entry || entry.resetAt < now) {
    commentRateLimitStore.set(userId, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

export async function addComment(ideaId: string, content: string) {
  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > 1000) {
    return { success: false, error: "Comment must be between 1 and 1000 characters." };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  if (!checkCommentRateLimit(user.id)) {
    return { success: false, error: "Rate limit exceeded. Please wait before commenting again." };
  }

  const { error } = await supabase
    .from("comments")
    .insert({
      idea_id: ideaId,
      content: trimmed,
    });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/ideas/${ideaId}`);
  return { success: true };
}

export async function editComment(commentId: string, content: string, ideaId: string) {
  const trimmed = content.trim();
  if (trimmed.length < 1 || trimmed.length > 1000) {
    return { success: false, error: "Comment must be between 1 and 1000 characters." };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const { error } = await supabase
    .from("comments")
    .update({ content: trimmed })
    .eq("id", commentId)
    .eq("author_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/ideas/${ideaId}`);
  return { success: true };
}

export async function deleteComment(commentId: string, ideaId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const { error } = await supabase
    .from("comments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", commentId)
    .eq("author_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/ideas/${ideaId}`);
  return { success: true };
}

export async function adminRemoveComment(commentId: string, ideaId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_remove_comment", {
    p_comment_id: commentId,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  if (!data.success) {
    return { success: false, error: data.error };
  }

  revalidatePath(`/ideas/${ideaId}`);
  return { success: true };
}
