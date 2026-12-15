import { createClient } from "@/lib/supabase/server";
import { updateProfile, changePassword } from "@/modules/users/actions";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";

async function SettingsContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name, role, account_status")
    .eq("id", user.id)
    .single();

  const isEmailPasswordUser = user.identities?.some((id) => id.provider === "email");

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans p-6 md:p-12">
      <div className="max-w-2xl mx-auto space-y-8">
        <header className="flex items-center justify-between border-b pb-6">
          <div>
            <h1 className="text-3xl font-bold">Account Settings</h1>
            <p className="text-sm text-zinc-500">Manage your profile and security credentials</p>
          </div>
          <Link href="/" className="text-sm font-medium hover:underline">← Home</Link>
        </header>

        <div className="space-y-6">
          {/* Profile Form */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border space-y-4">
            <h2 className="text-lg font-semibold">Profile Information</h2>
            <form action={async (formData) => {
              "use server";
              const res = await updateProfile(formData);
              if (!res.success) {
                throw new Error(res.error);
              }
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Username (Read-only)</label>
                <input
                  type="text"
                  disabled
                  value={profile?.username || ""}
                  className="w-full px-3 py-2 rounded-lg border bg-zinc-100 dark:bg-zinc-800 text-zinc-500 text-sm cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Display Name (2–50 characters)</label>
                <input
                  type="text"
                  name="display_name"
                  defaultValue={profile?.display_name || ""}
                  required
                  minLength={2}
                  maxLength={50}
                  className="w-full px-3 py-2 rounded-lg border bg-transparent text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={user.email || ""}
                  className="w-full px-3 py-2 rounded-lg border bg-zinc-100 dark:bg-zinc-800 text-zinc-500 text-sm cursor-not-allowed"
                />
              </div>

              <button
                type="submit"
                className="rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700 transition-colors"
              >
                Save Changes
              </button>
            </form>
          </div>

          {/* Password Change Form (Email/Password users only) */}
          {isEmailPasswordUser && (
            <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border space-y-4">
              <h2 className="text-lg font-semibold">Change Password</h2>
              <form action={async (formData) => {
                "use server";
                const res = await changePassword(formData);
                if (!res.success) {
                  throw new Error(res.error);
                }
              }} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">New Password (min 6 chars)</label>
                  <input
                    type="password"
                    name="new_password"
                    required
                    minLength={6}
                    className="w-full px-3 py-2 rounded-lg border bg-transparent text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}

          {/* Sign Out */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Sign Out</h2>
              <p className="text-xs text-zinc-500">Sign out of your account on this device</p>
            </div>
            <form action={async () => {
              "use server";
              const supabase = await createClient();
              await supabase.auth.signOut();
              redirect("/login");
            }}>
              <button
                type="submit"
                className="rounded-lg bg-red-600 text-white px-4 py-2 text-sm font-medium hover:bg-red-700 transition-colors"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-zinc-500">Loading settings...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
