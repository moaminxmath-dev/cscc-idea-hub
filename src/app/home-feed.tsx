import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import Link from "next/link";
import { getUnreadCount } from "@/modules/users/actions";

export const revalidate = 60; // 60 seconds revalidation for public feed

export default async function HomeContent({ searchParams }: { searchParams: Promise<{ category?: string; sort?: string; page?: string }> }) {
  const params = await searchParams;
  const categoryId = params.category;
  const sort = params.sort === "top" ? "top" : "newest";
  const page = Math.max(1, Number(params.page) || 1);
  const limit = 20;
  const offset = (page - 1) * limit;

  // Use cookie-free public client for public cached data
  const publicClient = createPublicClient();
  const { data: categories } = await publicClient
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order");

  let query = publicClient.from("public_idea_feed").select("*", { count: "exact" });
  if (categoryId) query = query.eq("category_id", categoryId);
  if (sort === "top") {
    query = query.order("score", { ascending: false }).order("id", { ascending: true });
  } else {
    query = query.order("created_at", { ascending: false }).order("id", { ascending: true });
  }
  query = query.range(offset, offset + limit - 1);

  const { data: ideas, count } = await query;
  const totalPages = Math.ceil((count || 0) / limit);

  // Use authenticated client only for personal/user state
  const userClient = await createClient();
  const { data: { user } } = await userClient.auth.getUser();
  
  // Check if user is an active admin on the server
  let isAdmin = false;
  if (user) {
    const { data: profile } = await userClient
      .from("profiles")
      .select("role, account_status")
      .eq("id", user.id)
      .single();
    isAdmin = profile?.role === "admin" && profile?.account_status === "active";
  }

  const unreadCount = user ? await getUnreadCount() : 0;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 p-6 md:p-12">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex items-center justify-between border-b pb-6">
          <div className="flex items-center gap-4">
            <div className="relative h-12 w-12 rounded-xl overflow-hidden shadow border border-emerald-500/20 bg-white flex-shrink-0">
              <img src="/CSCClogo_light.jpg" alt="CSCC Logo" className="h-full w-full object-cover" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">CSCC IdeaHub</h1>
              <p className="text-sm text-zinc-500">Computer Science Coding Club Community Ideas</p>
            </div>
          </div>
          <div>
            {user ? (
              <div className="flex items-center gap-3">
                {isAdmin && (
                  <Link href="/admin" className="rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-3 py-2 text-sm font-medium hover:opacity-90 transition-opacity">
                    Admin
                  </Link>
                )}
                <Link href="/ideas/new" className="rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium">Submit</Link>
                <Link href="/me/ideas" className="text-sm font-medium hover:underline">My Ideas</Link>
                <Link href="/notifications" className="text-sm font-medium hover:underline flex items-center gap-1">
                  Notifications
                  {unreadCount > 0 && (
                    <span className="bg-red-500 text-white text-xs px-1.5 py-0.2 rounded-full font-bold">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link href="/settings" className="text-sm font-medium hover:underline">Settings</Link>
              </div>
            ) : (
              <Link href="/login" className="rounded-lg bg-emerald-600 text-white px-4 py-2 text-sm font-medium">Sign In</Link>
            )}
          </div>
        </header>

        <div className="flex items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-xl border">
          <div className="flex items-center gap-2 overflow-x-auto">
            <Link href="/" className={`px-3 py-1.5 rounded-lg text-xs font-medium ${!categoryId ? "bg-zinc-900 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>All</Link>
            {categories?.map((cat) => (
              <Link key={cat.id} href={`/?category=${cat.id}&sort=${sort}`} className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${categoryId === cat.id ? "bg-zinc-900 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>{cat.name}</Link>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500">Sort:</span>
            <Link href={`/?${categoryId ? `category=${categoryId}&` : ""}sort=newest`} className={sort === "newest" ? "font-bold text-emerald-600" : "hover:underline"}>Newest</Link>
            <Link href={`/?${categoryId ? `category=${categoryId}&` : ""}sort=top`} className={sort === "top" ? "font-bold text-emerald-600" : "hover:underline"}>Top</Link>
          </div>
        </div>

        <div className="space-y-4">
          {!ideas || ideas.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 bg-white dark:bg-zinc-900 rounded-xl border">No approved ideas found.</div>
          ) : (
            ideas.map((idea) => (
              <div key={idea.id} className="rounded-xl border bg-white dark:bg-zinc-900 p-6 space-y-3 shadow-sm">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">{idea.category_name}</span>
                  <span className="font-semibold">Score: {idea.score}</span>
                </div>
                <h2 className="text-xl font-semibold"><Link href={`/ideas/${idea.id}`} className="hover:underline">{idea.title}</Link></h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">{idea.description}</p>
                <div className="flex items-center justify-between pt-2 text-xs text-zinc-500 border-t">
                  <span>By {idea.author_display_name || idea.author_username} • {new Date(idea.created_at).toLocaleDateString()}</span>
                  <Link href={`/ideas/${idea.id}`} className="font-medium text-emerald-600 hover:underline">View Details →</Link>
                </div>
              </div>
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-4">
            {page > 1 && <Link href={`/?${categoryId ? `category=${categoryId}&` : ""}sort=${sort}&page=${page - 1}`} className="px-4 py-2 rounded border text-sm">Previous</Link>}
            <span className="text-sm text-zinc-500">Page {page} of {totalPages}</span>
            {page < totalPages && <Link href={`/?${categoryId ? `category=${categoryId}&` : ""}sort=${sort}&page=${page + 1}`} className="px-4 py-2 rounded border text-sm">Next</Link>}
          </div>
        )}
      </div>
    </div>
  );
}
