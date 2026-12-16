import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense, use } from "react";

export const revalidate = 60; // 60 seconds revalidation for public idea details

async function IdeaContent({ id }: { id: string }) {
  // Use public client for fetching public idea details & score (cookie-free, cacheable)
  const publicClient = createPublicClient();
  const { data: idea, error } = await publicClient
    .from("ideas")
    .select(`
      *,
      categories ( name ),
      profiles ( username, display_name, avatar_url )
    `)
    .eq("id", id)
    .single();

  if (error || !idea) {
    notFound();
  }

  const { data: scoreData } = await publicClient
    .from("public_idea_scores")
    .select("score, upvotes, downvotes")
    .eq("idea_id", id)
    .single();

  const score = scoreData?.score || 0;

  // Use authenticated client for personal/admin permission checks
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isAuthor = user?.id === idea.author_id;

  let isAdmin = false;
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    isAdmin = profile?.role === "admin";
  }

  if (idea.deleted_at && !isAdmin) {
    notFound();
  }

  if (idea.status !== "approved" && !isAuthor && !isAdmin) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans p-6 md:p-12">
      <div className="max-w-3xl mx-auto space-y-8">
        <Link href="/" className="text-sm font-medium text-emerald-600 hover:underline">
          ← Back to Feed
        </Link>

        {idea.status === "archived" && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-300 space-y-2">
            <p className="font-semibold">⚠️ This idea has been superseded and archived.</p>
            {idea.previous_idea_id && (
              <p>An updated version of this proposal was submitted.</p>
            )}
          </div>
        )}

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded text-zinc-700 dark:text-zinc-300">
              {idea.categories?.name}
            </span>
            <span className="font-semibold text-zinc-900 dark:text-zinc-50">Score: {score}</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {idea.title}
          </h1>

          <div className="flex items-center gap-3 text-xs text-zinc-500 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <span>By {idea.profiles?.display_name || idea.profiles?.username}</span>
            <span>•</span>
            <span>{new Date(idea.created_at).toLocaleDateString()}</span>
            <span>•</span>
            <span className="capitalize font-medium text-emerald-600 dark:text-emerald-400">
              Status: {idea.status}
            </span>
          </div>

          <div className="prose dark:prose-invert max-w-none text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap text-sm leading-relaxed">
            {idea.description}
          </div>

          {isAuthor && idea.status === "approved" && (
            <div className="flex items-center gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <Link
                href={`/ideas/${idea.id}/edit`}
                className="rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2 text-sm font-medium hover:opacity-90"
              >
                Edit (Create New Version)
              </Link>
            </div>
          )}

          {isAuthor && ["pending", "rejected"].includes(idea.status) && (
            <div className="flex items-center gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <Link
                href={`/ideas/${idea.id}/edit`}
                className="rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2 text-sm font-medium hover:opacity-90"
              >
                Edit In-Place
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AsyncIdea({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <IdeaContent id={id} />;
}

export default function IdeaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading idea...</div>}>
      <AsyncIdea params={params} />
    </Suspense>
  );
}
