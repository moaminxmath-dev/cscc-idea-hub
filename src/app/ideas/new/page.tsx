"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { submitIdea } from "@/modules/ideas/actions";
import AIAssistButton from "@/components/ai-assist-button";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ThemeToggle from "@/components/theme-toggle";

interface Category {
  id: string;
  name: string;
}

export default function NewIdeaPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function fetchCategories() {
      const { data } = await supabase
        .from("categories")
        .select("id, name")
        .eq("is_active", true)
        .order("sort_order");
      if (data && data.length > 0) {
        setCategories(data);
        setCategoryId(data[0].id);
      }
    }
    fetchCategories();
  }, [supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await submitIdea({ title, description, categoryId });
    if (!res.success) {
      setError(res.error || "Failed to submit idea");
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground p-6 animate-fade-rise">
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-xl space-y-6 rounded-xl border border-border bg-surface p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg overflow-hidden border border-border bg-surface flex items-center justify-center p-1">
              <img src="/CSCClogo_light.jpg" alt="CSCC Logo" className="h-full w-full object-cover" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-foreground">
              Submit New Idea
            </h1>
          </div>
          <Link href="/" className="text-sm font-medium text-accent-dark dark:text-accent hover:underline">
            ← Back to Home
          </Link>
        </div>

        {error && (
          <div className="rounded-lg bg-danger-bg border border-danger/35 p-3 text-sm text-danger font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id} className="bg-surface text-foreground">
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Title (5–120 characters)
            </label>
            <input
              type="text"
              required
              minLength={5}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekly Tech Workshop"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1">
              Description (20–5000 characters, plain text)
            </label>
            <textarea
              required
              minLength={20}
              maxLength={5000}
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your idea in detail..."
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <AIAssistButton text={description} onAccept={(newText) => setDescription(newText)} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-accent-dark text-white font-medium py-2.5 px-4 text-sm hover:opacity-95 transition-opacity disabled:opacity-50 shadow-sm"
          >
            {loading ? "Submitting..." : "Submit Idea"}
          </button>
        </form>
      </div>
    </div>
  );
}
