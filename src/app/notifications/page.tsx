import { createClient } from "@/lib/supabase/server";
import { getNotifications, markNotificationRead, markAllNotificationsRead } from "@/modules/users/actions";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";

interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  message: string;
  related_idea_id: string | null;
  is_read: boolean;
  created_at: string;
}

async function NotificationsContent({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const limit = 20;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { notifications, total } = await getNotifications(page, limit);
  const totalPages = Math.ceil(total / limit);

  // Check which related ideas exist
  const ideaIds = (notifications as NotificationItem[]).map((n) => n.related_idea_id).filter(Boolean) as string[];
  let existingIdeaIds = new Set<string>();
  if (ideaIds.length > 0) {
    const { data: foundIdeas } = await supabase
      .from("ideas")
      .select("id")
      .in("id", ideaIds)
      .is("deleted_at", null);
    if (foundIdeas) {
      existingIdeaIds = new Set(foundIdeas.map((i: { id: string }) => i.id));
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="flex items-center justify-between border-b pb-6">
          <div>
            <h1 className="text-3xl font-bold">Notifications</h1>
            <p className="text-sm text-zinc-500">Stay updated on your ideas and discussions</p>
          </div>
          <div className="flex items-center gap-4">
            {(notifications as NotificationItem[]).some((n) => !n.is_read) && (
              <form action={async () => {
                "use server";
                await markAllNotificationsRead();
              }}>
                <button type="submit" className="text-sm font-medium text-emerald-600 hover:underline">
                  Mark all as read
                </button>
              </form>
            )}
            <Link href="/" className="text-sm font-medium hover:underline">← Home</Link>
          </div>
        </header>

        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 bg-white dark:bg-zinc-900 rounded-xl border">
              You have no notifications.
            </div>
          ) : (
            (notifications as NotificationItem[]).map((n) => {
              const hasIdea = n.related_idea_id && existingIdeaIds.has(n.related_idea_id);

              return (
                <div
                  key={n.id}
                  className={`p-4 rounded-xl border bg-white dark:bg-zinc-900 flex items-start justify-between gap-4 transition-colors ${
                    !n.is_read ? "border-emerald-500/50 bg-emerald-50/20 dark:bg-emerald-950/10" : ""
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{n.message}</p>
                    <div className="flex items-center gap-3 text-xs text-zinc-400">
                      <span>{new Date(n.created_at).toLocaleString()}</span>
                      {hasIdea ? (
                        <Link href={`/ideas/${n.related_idea_id}`} className="text-emerald-600 hover:underline font-medium">
                          View Idea →
                        </Link>
                      ) : n.related_idea_id ? (
                        <span className="italic text-zinc-400">(Idea no longer available)</span>
                      ) : null}
                    </div>
                  </div>

                  {!n.is_read && (
                    <form action={async () => {
                      "use server";
                      await markNotificationRead(n.id);
                    }}>
                      <button type="submit" className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 shrink-0">
                        Mark read
                      </button>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center gap-2 pt-4">
            {page > 1 && (
              <Link href={`/notifications?page=${page - 1}`} className="px-3 py-1.5 rounded border text-sm">
                Previous
              </Link>
            )}
            <span className="px-3 py-1.5 text-sm text-zinc-500">Page {page} of {totalPages}</span>
            {page < totalPages && (
              <Link href={`/notifications?page=${page + 1}`} className="px-3 py-1.5 rounded border text-sm">
                Next
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function NotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return (
    <Suspense fallback={<div className="p-12 text-center text-zinc-500">Loading notifications...</div>}>
      <NotificationsContent searchParams={searchParams} />
    </Suspense>
  );
}
