"use client";

import { useState } from "react";
import { voteIdea, withdrawVote } from "@/modules/votes/actions";
import { useRouter } from "next/navigation";

interface VoteButtonProps {
  ideaId: string;
  initialVote: number | null; // 1, -1, or null
  disabled?: boolean;
}

export default function VoteButton({ ideaId, initialVote, disabled = false }: VoteButtonProps) {
  const [currentVote, setCurrentVote] = useState<number | null>(initialVote);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleVote = async (value: number) => {
    if (disabled || loading) return;
    setLoading(true);
    setError(null);

    try {
      if (currentVote === value) {
        // Withdraw vote if clicking the same button
        const res = await withdrawVote(ideaId);
        if (!res.success) {
          setError(res.error || "Failed to withdraw vote");
        } else {
          setCurrentVote(null);
        }
      } else {
        // Cast or change vote
        const res = await voteIdea(ideaId, value);
        if (!res.success) {
          setError(res.error || "Failed to vote");
        } else {
          setCurrentVote(value);
        }
      }
      router.refresh();
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleVote(1)}
          disabled={disabled || loading}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
            currentVote === 1
              ? "bg-emerald-600 text-white border-emerald-600"
              : "bg-surface hover:bg-surface-subtle text-foreground border-border"
          } disabled:opacity-50`}
          title="Upvote"
        >
          <span>👍</span>
          <span>Upvote</span>
        </button>

        <button
          onClick={() => handleVote(-1)}
          disabled={disabled || loading}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
            currentVote === -1
              ? "bg-red-600 text-white border-red-600"
              : "bg-surface hover:bg-surface-subtle text-foreground border-border"
          } disabled:opacity-50`}
          title="Downvote"
        >
          <span>👎</span>
          <span>Downvote</span>
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
      )}
    </div>
  );
}
