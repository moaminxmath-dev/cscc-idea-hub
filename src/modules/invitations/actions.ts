"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateToken, hashToken } from "./token";
import { invitationValidateLimiter, invitationRedeemLimiter } from "@/lib/rate-limit";
import { cookies } from "next/headers";

async function verifyAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, account_status")
    .eq("id", user.id)
    .single();

  return profile?.role === "admin" && profile?.account_status === "active";
}

export async function createInvitation(email?: string, expiresInDays: number = 7) {
  if (!(await verifyAdmin())) {
    return { success: false, error: "Unauthorized" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const plainToken = generateToken();
  const tokenHash = hashToken(plainToken);
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("invitations")
    .insert({
      email: email ? email.trim().toLowerCase() : null,
      token_hash: tokenHash,
      created_by: user.id,
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  // Write audit log
  await adminClient.from("audit_log").insert({
    actor_id: user.id,
    action: "create_invitation",
    target_type: "invitation",
    target_id: data.id,
    details: { email: email || null, expires_at: expiresAt },
  });

  return { success: true, token: plainToken };
}

export async function revokeInvitation(invitationId: string) {
  if (!(await verifyAdmin())) {
    return { success: false, error: "Unauthorized" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  const adminClient = createAdminClient();
  const { error } = await adminClient
    .from("invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", invitationId);

  if (error) {
    return { success: false, error: error.message };
  }

  await adminClient.from("audit_log").insert({
    actor_id: user.id,
    action: "revoke_invitation",
    target_type: "invitation",
    target_id: invitationId,
  });

  return { success: true };
}

export async function validateInvitation(token: string, clientIp: string = "unknown") {
  const rateLimit = invitationValidateLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    return { success: false, error: "Too many requests. Please try again later." };
  }

  if (!token || typeof token !== "string" || token.length !== 64) {
    return { success: false, error: "Invalid invitation token format" };
  }

  const tokenHash = hashToken(token);
  const adminClient = createAdminClient();
  const { data: invite, error } = await adminClient
    .from("invitations")
    .select("*")
    .eq("token_hash", tokenHash)
    .single();

  if (error || !invite) {
    return { success: false, error: "Invalid invitation" };
  }

  if (invite.used_at) {
    return { success: false, error: "Invitation has already been used" };
  }

  if (invite.revoked_at) {
    return { success: false, error: "Invitation has been revoked" };
  }

  if (new Date(invite.expires_at) < new Date()) {
    return { success: false, error: "Invitation has expired" };
  }

  return { success: true, email: invite.email };
}

export async function redeemInvitation(username: string, displayName: string, clientIp: string = "unknown") {
  const rateLimit = invitationRedeemLimiter.check(clientIp);
  if (!rateLimit.allowed) {
    return { success: false, error: "Too many redemption attempts. Please try again later." };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get("invite_token")?.value;
  if (!token) {
    return { success: false, error: "No invitation token found. Please open your invitation link again." };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const tokenHash = hashToken(token);
  const adminClient = createAdminClient();

  const { data, error } = await adminClient.rpc("redeem_invitation", {
    p_token_hash: tokenHash,
    p_user_id: user.id,
    p_username: username.trim(),
    p_display_name: displayName.trim(),
  });

  if (error) {
    return { success: false, error: error.message };
  }

  if (!data.success) {
    return { success: false, error: data.error };
  }

  // Clear cookie on success
  cookieStore.delete("invite_token");

  return { success: true };
}
