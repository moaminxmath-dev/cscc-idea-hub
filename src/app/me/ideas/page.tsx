import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { deleteIdea } from "@/modules/ideas/actions";
import { redirect } from "next/navigation";
import { Suspense } from "react";

async function MyIdeasContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: ideas } = await supabase
    .from("ideas")
    .select(`
      *,
      categories ( name )
    `)
    .eq("author_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans p-6 md:p-12">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">My Ideas</h1>
            <p className="text-sm text-zinc-500">Manage your submitted proposals and track their status</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/ideas/new" className="rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium hover:bg-emerald-700">Submit New Idea</Link>
            <Link href="/" className="text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:underline">← Home</Link>
          </div>
        </header>

        <div className="space-y-4">
          {!ideas || ideas.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
              You haven&apos;t submitted any ideas yet.
            </div>
          ) : (
            ideas.map((idea) => (
              <div key={idea.id} className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-3 shadow-sm flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-zinc-700 dark:text-zinc-300">{idea.categories?.name}</span>
                    <span className={`px-2 py-0.5 rounded font-medium capitalize ${
                      idea.status === "approved" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" :
                      idea.status === "rejected" ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" :
                      idea.status === "archived" ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" :
                      "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                    }`}>
                      {idea.status}
                    </span>
                  </div>
                  <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50"><Link href={`/ideas/${idea.id}`} className="hover:underline">{idea.title}</Link></h2>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">{idea.description}</p>
                  {idea.rejection_reason && (
                    <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-2 rounded">
                      Rejection Reason: {idea.rejection_reason}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                  <span className="text-zinc-500">Submitted on {new Date(idea.created_at).toLocaleDateString()}</span>
                  <div className="flex items-center gap-3">
                    {idea.status !== "archived" && (
                      <Link href={`/ideas/${idea.id}/edit`} className="font-medium text-emerald-600 hover:underline">Edit</Link>
                    )}
                    <form action={async () => {
                      "use server";
                      await deleteIdea(idea.id);
                    }}>
                      <button type="submit" className="font-medium text-red-600 hover:underline">Delete</button>
                    </form>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function MyIdeasPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading your ideas...</div>}>
      <MyIdeasContent />
    </Suspense>
  );
}

