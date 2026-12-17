import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense, use } from "react";
import { addComment } from "@/modules/comments/actions";

export const revalidate = 0; // Dynamic for real-time comment / idea state

async function IdeaContent({ id }: { id: string }) {
  // Use authenticated client (which handles session cookies correctly for both auth & anon)
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch idea with relations using supabase client
  const { data: idea, error } = await supabase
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

  // Fetch score
  const { data: scoreData } = await supabase
    .from("public_idea_scores")
    .select("score, upvotes, downvotes")
    .eq("idea_id", id)
    .single();

  const score = scoreData?.score || 0;
  const upvotes = scoreData?.upvotes || 0;
  const downvotes = scoreData?.downvotes || 0;

  // Fetch comments
  const { data: comments } = await supabase
    .from("public_comments_view")
    .select("*")
    .eq("idea_id", id)
    .order("created_at", { ascending: true });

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
            <div className="flex items-center gap-3 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              <span>Score: {score}</span>
              <span className="text-emerald-600">👍 {upvotes}</span>
              <span className="text-red-600">👎 {downvotes}</span>
            </div>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {idea.title}
          </h1>

          <div className="flex items-center gap-3 text-xs text-zinc-500 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <span>By {idea.profiles?.display_name || idea.profiles?.username || "Anonymous"}</span>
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

        {/* Comments Section */}
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            Comments ({comments?.length || 0})
          </h2>

          <div className="space-y-4">
            {comments && comments.length > 0 ? (
              comments.map((comment: any) => (
                <div key={comment.id} className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 space-y-1">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {comment.author_display_name || comment.author_username || "Community Member"}
                    </span>
                    <span>{new Date(comment.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-zinc-800 dark:text-zinc-200">{comment.content}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-zinc-500 italic">No comments yet. Be the first to share your thoughts!</p>
            )}
          </div>

          {user ? (
            <form action={async (formData) => {
              "use server";
              const content = formData.get("content") as string;
              if (content) {
                await addComment(id, content);
              }
            }} className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Leave a comment
              </label>
              <textarea
                name="content"
                required
                rows={3}
                placeholder="Share constructive feedback..."
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 text-sm transition-colors"
              >
                Post Comment
              </button>
            </form>
          ) : (
            <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 text-sm text-zinc-600 dark:text-zinc-400">
              Please <Link href="/login" className="text-emerald-600 font-medium hover:underline">sign in</Link> to leave a comment.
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
