"use client";

import { useState } from "react";
import { redeemInvitation } from "@/modules/invitations/actions";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterCompletePage() {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate username format (3-30 chars, letters, numbers, _, -)
    const usernameRegex = /^[a-zA-Z0-9_-]{3,30}$/;
    if (!usernameRegex.test(username)) {
      setError("Username must be 3-30 characters and contain only letters, numbers, underscores, or hyphens.");
      setLoading(false);
      return;
    }

    const res = await redeemInvitation(username, displayName);
    if (!res.success) {
      setError(res.error || "Failed to complete registration");
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-6">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 shadow-sm">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Complete Your Profile
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Choose your username and display name for IdeaHub
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/50 p-3 text-sm text-red-600 dark:text-red-400">
            {error.includes("No invitation token found") ? (
              <span>
                {error}{" "}
                <Link href="/register" className="underline font-medium">
                  Go back to invitation
                </Link>
              </span>
            ) : (
              error
            )}
          </div>
        )}

        <form onSubmit={handleComplete} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. alex_smith"
            />
            <p className="mt-1 text-xs text-zinc-400">3-30 characters: letters, numbers, _, -</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Display Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. Alex Smith"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 text-sm transition-colors disabled:opacity-50"
          >
            {loading ? "Completing..." : "Complete Registration"}
          </button>
        </form>
      </div>
    </div>
  );
}
