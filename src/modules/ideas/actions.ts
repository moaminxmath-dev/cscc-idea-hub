"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateIdeaWithAI } from "@/modules/ai-moderation/gemini";
import { revalidatePath } from "next/cache";

// Simple rate limiter for idea submission
const submissionStore = new Map<string, { count: number; resetAt: number }>();

function checkSubmissionRateLimit(userId: string): boolean {
  const now = Date.now();
  const windowMs = 60_000; // 1 minute
  const limit = 5; // 5 submissions per minute

  const entry = submissionStore.get(userId);
  if (!entry || entry.resetAt < now) {
    submissionStore.set(userId, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

export async function submitIdea(formData: { title: string; description: string; categoryId: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  if (!checkSubmissionRateLimit(user.id)) {
    return { success: false, error: "Rate limit exceeded. Please wait before submitting another idea." };
  }

  const title = formData.title.trim();
  const description = formData.description.trim();

  if (title.length < 5 || title.length > 120) {
    return { success: false, error: "Title must be between 5 and 120 characters." };
  }
  if (description.length < 20 || description.length > 5000) {
    return { success: false, error: "Description must be between 20 and 5000 characters." };
  }

  const { data, error } = await supabase
    .from("ideas")
    .insert({
      title,
      description,
      category_id: formData.categoryId,
    })
    .select("id")
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  // Trigger AI Moderation evaluation asynchronously (never blocks submission)
  try {
    const adminClient = createAdminClient();
    const { data: policy } = await adminClient
      .from('moderation_policies')
      .select('id, policy_text')
      .eq('is_active', true)
      .single();

    if (policy) {
      const evalResult = await evaluateIdeaWithAI(title, description, policy.policy_text);
      await adminClient.from('moderation_reviews').insert({
        idea_id: data.id,
        policy_id: policy.id,
        ai_recommendation: evalResult.recommendation,
        ai_reason: evalResult.explanation,
        model_provider: evalResult.modelProvider,
        model_identifier: evalResult.modelIdentifier,
        review_status: 'awaiting_admin',
      });
    }
  } catch (aiErr) {
    console.error('AI Moderation trigger failed:', aiErr);
  }

  revalidatePath("/");
  return { success: true, id: data.id };
}

export async function editIdea(formData: { id: string; title: string; description: string; categoryId: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const title = formData.title.trim();
  const description = formData.description.trim();

  if (title.length < 5 || title.length > 120) {
    return { success: false, error: "Title must be between 5 and 120 characters." };
  }
  if (description.length < 20 || description.length > 5000) {
    return { success: false, error: "Description must be between 20 and 5000 characters." };
  }

  // Fetch current idea status
  const { data: idea, error: fetchError } = await supabase
    .from("ideas")
    .select("status, author_id")
    .eq("id", formData.id)
    .single();

  if (fetchError || !idea) {
    return { success: false, error: "Idea not found" };
  }

  if (idea.author_id !== user.id) {
    return { success: false, error: "Unauthorized" };
  }

  if (idea.status === "archived" || idea.status === "rejected") {
    // If rejected, editing in place resets to pending
    const { error } = await supabase
      .from("ideas")
      .update({
        title,
        description,
        category_id: formData.categoryId,
        status: "pending",
      })
      .eq("id", formData.id);

    if (error) return { success: false, error: error.message };
  } else if (idea.status === "pending") {
    const { error } = await supabase
      .from("ideas")
      .update({
        title,
        description,
        category_id: formData.categoryId,
      })
      .eq("id", formData.id);

    if (error) return { success: false, error: error.message };
  } else if (idea.status === "approved") {
    // Approved idea edit uses archive_and_replace_idea RPC
    // Must use USER'S authenticated client (not admin) so auth.uid() matches the author
    const { data: newId, error: rpcError } = await supabase.rpc("archive_and_replace_idea", {
      p_idea_id: formData.id,
      p_title: title,
      p_description: description,
      p_category_id: formData.categoryId,
    });

    if (rpcError) {
      return { success: false, error: rpcError.message };
    }
    return { success: true, id: newId };
  }

  revalidatePath("/");
  return { success: true, id: formData.id };
}

export async function deleteIdea(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const { data: idea } = await supabase.from("ideas").select("author_id").eq("id", id).single();
  if (!idea || idea.author_id !== user.id) {
    return { success: false, error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("ideas")
    .update({ deleted_at: new Date().toISOString(), is_featured: false })
    .eq("id", id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/");
  return { success: true };
}

export async function getIdeaFeed(params: {
  page?: number;
  limit?: number;
  categoryId?: string;
  sort?: "newest" | "top";
}) {
  const supabase = await createClient();
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(50, Math.max(1, params.limit || 20));
  const offset = (page - 1) * limit;

  let query = supabase.from("public_idea_feed").select("*", { count: "exact" });

  if (params.categoryId) {
    query = query.eq("category_id", params.categoryId);
  }

  if (params.sort === "top") {
    query = query.order("score", { ascending: false }).order("id", { ascending: true });
  } else {
    query = query.order("created_at", { ascending: false }).order("id", { ascending: true });
  }

  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;
  if (error) return { data: [], count: 0, error: error.message };

  return { data: data || [], count: count || 0, error: null };
}
