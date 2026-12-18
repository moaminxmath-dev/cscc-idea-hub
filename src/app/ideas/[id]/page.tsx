/* eslint-disable @typescript-eslint/no-explicit-any */

import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense, use } from "react";
import { addComment } from "@/modules/comments/actions";
import ThemeToggle from "@/components/theme-toggle";
import VoteButton from "@/components/vote-button";

export const revalidate = 0; // Dynamic for real-time comment / idea state

async function IdeaContent({ id }: { id: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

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

  const { data: scoreData } = await supabase
    .from("public_idea_scores")
    .select("score, upvotes, downvotes")
    .eq("idea_id", id)
    .single();

  const score = scoreData?.score || 0;
  const upvotes = scoreData?.upvotes || 0;
  const downvotes = scoreData?.downvotes || 0;
  let userVote: number | null = null;
  if (user) {
    const { data: voteData } = await supabase
      .from("votes")
      .select("vote_value")
      .eq("idea_id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    userVote = voteData?.vote_value ?? null;
  }

  const { data: comments } = await supabase
    .from("public_comments_view")
    .select("*")
    .eq("idea_id", id)
    .order("created_at", { ascending: true });

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'approved':
        return <span className="badge badge-approved">Approved</span>;
      case 'pending':
        return <span className="badge badge-pending">Pending</span>;
      case 'rejected':
        return <span className="badge badge-rejected">Rejected</span>;
      case 'archived':
        return <span className="badge badge-archived">Archived</span>;
      default:
        return <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-surface-subtle text-muted uppercase tracking-wider">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans p-6 md:p-12 animate-fade-rise">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-sm font-medium text-accent-dark dark:text-accent hover:underline">
            ← Back to Feed
          </Link>
          <ThemeToggle />
        </div>

        {idea.status === "archived" && (
          <div className="rounded-xl border border-warning bg-warning-bg p-4 text-sm text-warning space-y-2">
            <p className="flex items-center gap-2 font-semibold"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 2 20h20zM12 10v4M12 17.5v.01" /></svg> This idea has been superseded and archived.</p>
            {idea.previous_idea_id && (
              <p>An updated version of this proposal was submitted.</p>
            )}
          </div>
        )}

        <div className="card space-y-6">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium bg-surface-subtle text-muted px-2.5 py-1 rounded-md border border-border">
              {idea.categories?.name}
            </span>
            <div className="flex items-center gap-3 text-sm font-semibold">
              <span className="text-ink dark:text-foreground">Score: <strong className="text-accent-dark dark:text-accent text-base">{score}</strong></span>
              <span className="inline-flex items-center gap-1 text-success" title="Upvotes"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>{upvotes}</span>
              <span className="inline-flex items-center gap-1 text-danger" title="Downvotes"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>{downvotes}</span>
            </div>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-ink dark:text-foreground">
            {idea.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted border-b border-border pb-4">
            <span>By <strong className="text-foreground">{idea.profiles?.display_name || idea.profiles?.username || "Anonymous"}</strong></span>
            <span>•</span>
            <span>{new Date(idea.created_at).toLocaleDateString()}</span>
            <span>•</span>
            {getStatusBadge(idea.status)}
          </div>

          <div className="prose dark:prose-invert max-w-none text-foreground/90 whitespace-pre-wrap text-sm leading-relaxed">
            {idea.description}
          </div>
          {idea.status === "approved" && (
            <div className="pt-4 border-t border-border flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-foreground mb-2">Cast your vote</h3>
                {user ? (
                  isAuthor ? (
                    <p className="text-xs text-muted">You cannot vote on your own idea.</p>
                  ) : (
                    <VoteButton ideaId={id} initialVote={userVote} />
                  )
                ) : (
                  <p className="text-xs text-muted">
                    Please <Link href="/login" className="text-accent-dark dark:text-accent font-medium hover:underline">sign in</Link> to vote.
                  </p>
                )}
              </div>
            </div>
          )}

          {isAuthor && idea.status === "approved" && (
            <div className="flex items-center gap-4 pt-4 border-t border-border">
              <Link
                href={`/ideas/${idea.id}/edit`}
                className="btn btn-primary"
              >
                Edit (Create New Version)
              </Link>
            </div>
          )}

          {isAuthor && ["pending", "rejected"].includes(idea.status) && (
            <div className="flex items-center gap-4 pt-4 border-t border-border">
              <Link
                href={`/ideas/${idea.id}/edit`}
                className="btn btn-primary"
              >
                Edit In-Place
              </Link>
            </div>
          )}
        </div>

        {/* Comments Section */}
        <div className="card space-y-6">
          <h2 className="text-xl font-bold text-ink dark:text-foreground">
            Comments ({comments?.length || 0})
          </h2>

          <div className="space-y-4">
            {comments && comments.length > 0 ? (
              comments.map((comment: any) => (
                <div key={comment.id} className="p-4 rounded-lg bg-surface-subtle border border-border space-y-1">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span className="font-medium text-foreground">
                      {comment.author_display_name || comment.author_username || "Community Member"}
                    </span>
                    <span>{new Date(comment.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-foreground/90">{comment.content}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted italic">No comments yet. Be the first to share your thoughts!</p>
            )}
          </div>

          {user ? (
            <form action={async (formData) => {
              "use server";
              const content = formData.get("content") as string;
              if (content) {
                await addComment(id, content);
              }
            }} className="space-y-3 pt-4 border-t border-border">
              <label className="block text-sm font-medium text-foreground">
                Leave a comment
              </label>
              <textarea
                name="content"
                required
                rows={3}
                placeholder="Share constructive feedback..."
                className="input w-full"
              />
              <button
                type="submit"
                className="btn btn-primary"
              >
                Post Comment
              </button>
            </form>
          ) : (
            <div className="pt-4 border-t border-border text-sm text-muted">
              Please <Link href="/login" className="text-accent-dark dark:text-accent font-medium hover:underline">sign in</Link> to leave a comment.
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
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-muted">Loading idea...</div>}>
      <AsyncIdea params={params} />
    </Suspense>
  );
}
