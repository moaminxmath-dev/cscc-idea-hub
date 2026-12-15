"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { createInvitation, revokeInvitation } from "@/modules/invitations/actions";
import Link from "next/link";

interface Invitation {
  id: string;
  email: string | null;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export default function AdminInvitationsPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [newLink, setNewLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const supabase = createClient();

  const fetchInvitations = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("invitations")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setInvitations(data || []);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchInvitations();
  }, [fetchInvitations]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError(null);
    setNewLink(null);

    const res = await createInvitation(email ? email : undefined, Number(expiresInDays));
    if (!res.success) {
      setError(res.error || "Failed to create invitation");
    } else if (res.token) {
      const inviteUrl = `${window.location.origin}/register?invite=${res.token}`;
      setNewLink(inviteUrl);
      setEmail("");
      fetchInvitations();
    }
    setActionLoading(false);
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Are you sure you want to revoke this invitation?")) return;
    setActionLoading(true);
    const res = await revokeInvitation(id);
    if (!res.success) {
      setError(res.error || "Failed to revoke invitation");
    } else {
      fetchInvitations();
    }
    setActionLoading(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-zinc-950 p-8">
      <div className="max-w-5xl mx-auto w-full space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Manage Invitations
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Create and manage club membership invitations.
            </p>
          </div>
          <Link
            href="/admin"
            className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            ← Back to Admin
          </Link>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/50 p-4 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {newLink && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/50 p-4 space-y-2 border border-emerald-200 dark:border-emerald-800">
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
              Invitation created successfully! Copy the link below (shown only once):
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={newLink}
                className="w-full rounded bg-white dark:bg-zinc-900 border border-emerald-300 dark:border-emerald-700 px-3 py-1.5 text-sm font-mono text-zinc-800 dark:text-zinc-200"
              />
              <button
                onClick={() => navigator.clipboard.writeText(newLink)}
                className="rounded bg-emerald-600 text-white px-4 py-1.5 text-sm font-medium hover:bg-emerald-700 transition-colors"
              >
                Copy
              </button>
            </div>
          </div>
        )}


        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">
            Create New Invitation
          </h2>
          <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Restrict to Email (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="member@example.com"
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="w-full sm:w-48">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Expires In (Days)
              </label>
              <input
                type="number"
                min="1"
                max="365"
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={actionLoading}
              className="w-full sm:w-auto rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-6 text-sm transition-colors disabled:opacity-50"
            >
              {actionLoading ? "Creating..." : "Create Invitation"}
            </button>
          </form>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden shadow-sm">
          <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Existing Invitations
            </h2>
          </div>
          {loading ? (
            <div className="p-8 text-center text-zinc-500">Loading invitations...</div>
          ) : invitations.length === 0 ? (
            <div className="p-8 text-center text-zinc-500">No invitations found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-zinc-500">
                    <th className="p-4 font-medium">Email Restriction</th>
                    <th className="p-4 font-medium">Status</th>
                    <th className="p-4 font-medium">Expires At</th>
                    <th className="p-4 font-medium">Created At</th>
                    <th className="p-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
                  {invitations.map((inv) => {
                    const isExpired = new Date(inv.expires_at) < new Date();
                    let status = "Active";
                    let badgeColor = "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";

                    if (inv.used_at) {
                      status = "Used";
                      badgeColor = "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
                    } else if (inv.revoked_at) {
                      status = "Revoked";
                      badgeColor = "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
                    } else if (isExpired) {
                      status = "Expired";
                      badgeColor = "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
                    }

                    return (
                      <tr key={inv.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/50">
                        <td className="p-4 font-mono text-xs">
                          {inv.email || <span className="text-zinc-400 italic">None (Any)</span>}
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeColor}`}>
                            {status}
                          </span>
                        </td>
                        <td className="p-4 text-xs">{new Date(inv.expires_at).toLocaleString()}</td>
                        <td className="p-4 text-xs">{new Date(inv.created_at).toLocaleString()}</td>
                        <td className="p-4 text-right">
                          {!inv.used_at && !inv.revoked_at && !isExpired && (
                            <button
                              onClick={() => handleRevoke(inv.id)}
                              disabled={actionLoading}
                              className="text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400 hover:underline"
                            >
                              Revoke
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

