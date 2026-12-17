"use client";

import { useState } from "react";
import { editIdea } from "@/modules/ideas/actions";
import AIAssistButton from "@/components/ai-assist-button";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Category {
  id: string;
  name: string;
}

interface Idea {
  id: string;
  title: string;
  description: string;
  category_id: string;
  status: string;
}

export default function EditIdeaForm({
  initialIdea,
  initialCategories,
}: {
  initialIdea: Idea;
  initialCategories: Category[];
  isAuthor: boolean;
  isAdmin: boolean;
}) {
  const [categories] = useState<Category[]>(initialCategories);
  const [title, setTitle] = useState(initialIdea.title);
  const [description, setDescription] = useState(initialIdea.description);
  const [categoryId, setCategoryId] = useState(initialIdea.category_id);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const res = await editIdea({ id: initialIdea.id, title, description, categoryId });
    if (!res.success) {
      setError(res.error || "Failed to update idea");
      setSaving(false);
    } else {
      router.push(`/ideas/${res.id || initialIdea.id}`);
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-6">
      <div className="w-full max-w-xl space-y-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Edit Idea {initialIdea.status === "approved" ? "(Will create new version)" : ""}
          </h1>
          <Link href={`/ideas/${initialIdea.id}`} className="text-sm font-medium text-emerald-600 hover:underline">
            ← Cancel
          </Link>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/50 p-3 text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {initialIdea.status !== "archived" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id} className="dark:bg-zinc-900">
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Title (5–120 characters)
              </label>
              <input
                type="text"
                required
                minLength={5}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Description (20–5000 characters)
              </label>
              <textarea
                required
                minLength={20}
                maxLength={5000}
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <AIAssistButton text={description} onAccept={(newText) => setDescription(newText)} />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 px-4 text-sm transition-colors disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
