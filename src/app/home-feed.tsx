import Logo from '@/components/logo';
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import Link from "next/link";
import { getUnreadCount } from "@/modules/users/actions";
import ThemeToggle from "@/components/theme-toggle";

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
    <div className="min-h-screen bg-background text-foreground p-6 md:p-12 animate-fade-rise">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-border pb-6 gap-4">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <Logo />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-ink dark:text-foreground">CSCC IdeaHub</h1>
              <p className="text-sm text-muted">Computer Science Coding Club Community Ideas</p>
            </div>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-3">
                {isAdmin && (
                  <Link href="/admin" className="btn btn-primary">
                    Admin
                  </Link>
                )}
                <Link href="/ideas/new" className="btn btn-primary">
                  Submit Idea
                </Link>
                <Link href="/me/ideas" className="text-sm font-medium text-muted hover:text-foreground transition-colors">My Ideas</Link>
                <Link href="/notifications" className="text-sm font-medium text-muted hover:text-foreground transition-colors flex items-center gap-1 relative">
                  Notifications
                  {unreadCount > 0 && (
                    <span className="bg-danger text-on-danger text-xs px-1.5 py-0.2 rounded-full font-bold">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link href="/settings" className="text-sm font-medium text-muted hover:text-foreground transition-colors">Settings</Link>
              </div>
            ) : (
              <Link href="/login" className="btn btn-primary">
                Sign In
              </Link>
            )}
          </div>
        </header>

        <div className="card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 !p-4">
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
            <Link href="/" className={`chip ${!categoryId ? "chip-active" : ""}`}>All</Link>
            {categories?.map((cat) => (
              <Link key={cat.id} href={`/?category=${cat.id}&sort=${sort}`} className={`chip ${categoryId === cat.id ? "chip-active" : ""}`}>{cat.name}</Link>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs self-end sm:self-center">
            <span className="text-muted">Sort:</span>
            <Link href={`/?${categoryId ? `category=${categoryId}&` : ""}sort=newest`} className={sort === "newest" ? "font-bold text-accent-dark dark:text-accent" : "text-muted hover:text-foreground"}>Newest</Link>
            <span className="text-muted">•</span>
            <Link href={`/?${categoryId ? `category=${categoryId}&` : ""}sort=top`} className={sort === "top" ? "font-bold text-accent-dark dark:text-accent" : "text-muted hover:text-foreground"}>Top</Link>
          </div>
        </div>

        <div className="space-y-4">
          {!ideas || ideas.length === 0 ? (
            <div className="card text-center space-y-3 flex flex-col items-center justify-center">
              <Logo />
              <p>No approved ideas found. Be the first to submit one!</p>
            </div>
          ) : (
            ideas.map((idea) => (
              <div key={idea.id} className="card space-y-3 card-hover">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium bg-surface-subtle text-muted px-2.5 py-1 rounded-md border border-border">{idea.category_name}</span>
                  <span className="font-bold text-accent-dark dark:text-accent">Score: {idea.score}</span>
                </div>
                <h2 className="text-xl font-semibold"><Link href={`/ideas/${idea.id}`} className="hover:text-accent-dark dark:hover:text-accent transition-colors">{idea.title}</Link></h2>
                <p className="text-sm text-muted line-clamp-2">{idea.description}</p>
                <div className="flex items-center justify-between pt-3 text-xs text-muted border-t border-border">
                  <span>By <strong className="text-foreground">{idea.author_display_name || idea.author_username}</strong> • {new Date(idea.created_at).toLocaleDateString()}</span>
                  <Link href={`/ideas/${idea.id}`} className="font-medium text-accent-dark dark:text-accent hover:underline">View Details →</Link>
                </div>
              </div>
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-4">
            {page > 1 && <Link href={`/?${categoryId ? `category=${categoryId}&` : ""}sort=${sort}&page=${page - 1}`} className="px-4 py-2 rounded-lg border border-border bg-surface text-sm font-medium hover:bg-surface-subtle transition-colors">Previous</Link>}
            <span className="text-sm text-muted">Page {page} of {totalPages}</span>
            {page < totalPages && <Link href={`/?${categoryId ? `category=${categoryId}&` : ""}sort=${sort}&page=${page + 1}`} className="px-4 py-2 rounded-lg border border-border bg-surface text-sm font-medium hover:bg-surface-subtle transition-colors">Next</Link>}
          </div>
        )}
      </div>
    </div>
  );
}
