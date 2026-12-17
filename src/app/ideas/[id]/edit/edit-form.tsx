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
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="card w-full space-y-6 max-w-xl">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Edit Idea {initialIdea.status === "approved" ? "(Will create new version)" : ""}
          </h1>
          <Link href={`/ideas/${initialIdea.id}`} className="text-sm font-medium text-accent-dark hover:underline">
            ← Cancel
          </Link>
        </div>

        {error && (
          <div className="rounded-lg bg-danger-bg p-3 text-sm text-danger">
            {error}
          </div>
        )}

        {initialIdea.status !== "archived" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="input w-full"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id} className="">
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
                className="input w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">
                Description (20–5000 characters)
              </label>
              <textarea
                required
                minLength={20}
                maxLength={5000}
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input w-full"
              />
              <AIAssistButton text={description} onAccept={(newText) => setDescription(newText)} />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary w-full"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
