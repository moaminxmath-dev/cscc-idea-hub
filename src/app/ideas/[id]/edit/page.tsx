import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Suspense, use } from "react";
import EditIdeaForm from "./edit-form";
import { createPublicClient } from "@/lib/supabase/public";

export const revalidate = 60;

async function EditIdeaContent({ id }: { id: string }) {
  // Use public client for fetching categories (cookie-free, cacheable)
  const publicClient = createPublicClient();
  const { data: categories } = await publicClient
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order");

  // Use authenticated client for fetching idea with auth checks
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: idea, error } = await supabase
    .from("ideas")
    .select("*")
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

  if (!isAuthor && !isAdmin) {
    notFound();
  }

  if (idea.status === "archived") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-6">
        <div className="max-w-xl mx-auto text-center rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-8">
          <p className="text-lg font-medium text-amber-800 dark:text-amber-300">This idea has been archived and cannot be edited.</p>
          <p className="text-sm text-amber-600 dark:text-amber-400 mt-2">An updated version may exist as a separate idea.</p>
        </div>
      </div>
    );
  }

  return (
    <EditIdeaForm 
      initialIdea={idea} 
      initialCategories={categories || []} 
      isAuthor={isAuthor}
      isAdmin={isAdmin}
    />
  );
}

function AsyncEditIdea({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <EditIdeaContent id={id} />;
}

export default function EditIdeaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading...</div>}>
      <AsyncEditIdea params={params} />
    </Suspense>
  );
}


