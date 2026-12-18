"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const voteRateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkVoteRateLimit(userId: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const limit = 30;

  const entry = voteRateLimitStore.get(userId);
  if (!entry || entry.resetAt < now) {
    voteRateLimitStore.set(userId, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

export async function voteIdea(ideaId: string, value: number) {
  if (value !== 1 && value !== -1) {
    return { success: false, error: "Invalid vote value" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  if (!checkVoteRateLimit(user.id)) {
    return { success: false, error: "Rate limit exceeded. Please wait." };
  }

  const { data, error } = await supabase.rpc("vote_idea", {
    p_idea_id: ideaId,
    p_vote_value: value,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  if (!data.success) {
    return { success: false, error: data.error };
  }

  revalidatePath(`/ideas/${ideaId}`);
  revalidatePath("/");
  return { success: true };
}

export async function withdrawVote(ideaId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const { data, error } = await supabase.rpc("withdraw_vote", {
    p_idea_id: ideaId,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  if (!data.success) {
    return { success: false, error: data.error };
  }

  revalidatePath(`/ideas/${ideaId}`);
  revalidatePath("/");
  return { success: true };
}
