import { connection } from 'next/server';
/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any */
import { getModerationQueue, moderateIdea, setFeaturedIdea } from '@/modules/admin/actions';
import Link from 'next/link';
import { Suspense } from 'react';
import ThemeToggle from '@/components/theme-toggle';

async function ModerationQueueContent({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    const sp = await searchParams;
    const page = Number(sp.page) || 1;
    const { ideas } = await getModerationQueue(page, 20);

    if (ideas.length === 0) {
        return (
            <div className="bg-surface p-12 rounded-xl shadow-sm border border-border text-center text-muted">
                No pending ideas in the moderation queue.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {ideas.map((idea: any) => (
                <div key={idea.id} className="bg-surface p-6 rounded-xl shadow-sm border border-border space-y-4">
                    <div className="flex justify-between items-start gap-4">
                        <div>
                            <h2 className="text-xl font-semibold text-ink dark:text-foreground">{idea.title}</h2>
                            <p className="text-xs text-muted mt-1">
                                Submitted by <span className="font-medium text-foreground">@{idea.profiles?.username || 'unknown'}</span> ({idea.profiles?.display_name}) in <span className="bg-surface-subtle border border-border px-2 py-0.5 rounded">{idea.categories?.name}</span> on {new Date(idea.created_at).toLocaleDateString()}
                            </p>
                        </div>
                        <span className="bg-warning/10 border border-warning/20 text-warning text-xs px-2.5 py-1 rounded-md font-semibold uppercase tracking-wider">
                            {idea.status}
                        </span>
                    </div>

                    <p className="text-foreground/95 whitespace-pre-wrap bg-surface-subtle border border-border p-4 rounded-lg text-sm">{idea.description}</p>

                    {idea.latest_review ? (
                        <div className={`p-4 rounded-lg border text-sm ${
                            idea.latest_review.ai_recommendation === 'approve' ? 'bg-success-bg border-success/35 text-success' :
                            idea.latest_review.ai_recommendation === 'reject' ? 'bg-danger-bg border-danger/35 text-danger' :
                            'bg-warning-bg border-warning/35 text-warning'
                        }`}>
                            <div className="flex items-center justify-between font-semibold mb-1">
                                <span>AI Recommendation: {idea.latest_review.ai_recommendation.toUpperCase()}</span>
                                <span className="text-xs font-normal opacity-75">Model: {idea.latest_review.model_identifier}</span>
                            </div>
                            <p className="text-xs opacity-95">{idea.latest_review.ai_reason}</p>
                        </div>
                    ) : (
                        <div className="p-3 rounded-lg border border-border bg-surface-subtle text-muted text-xs italic">
                            AI evaluation pending or unavailable.
                        </div>
                    )}

                    <div className="flex flex-wrap gap-3 pt-3 border-t border-border">
                        <form action={async (formData) => {
                            'use server';
                            const reason = formData.get('reason') as string || 'Approved by admin';
                            await moderateIdea(idea.id, 'approved', reason);
                        }}>
                            <input type="hidden" name="reason" value="Manually approved" />
                            <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm">
                                Approve
                            </button>
                        </form>

                        <form action={async (formData) => {
                            'use server';
                            const rejectReason = formData.get('rejectReason') as string || 'Does not meet club guidelines';
                            await moderateIdea(idea.id, 'rejected', 'Manually rejected', rejectReason);
                        }} className="flex items-center gap-2">
                            <input 
                                type="text" 
                                name="rejectReason" 
                                placeholder="Rejection reason..." 
                                required
                                className="border border-border rounded-lg bg-surface px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                            <button type="submit" className="bg-danger text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity shadow-sm">
                                Reject
                            </button>
                        </form>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default async function AdminIdeasPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    await connection();
    return (
        <main className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-fade-rise">
            <div className="flex justify-between items-center border-b border-border pb-6">
                <div className="flex items-center gap-3">
                    <img src="/logo.svg" alt="Logo" className="h-8 w-8 object-contain" />
                    <div>
                        <h1 className="text-2xl font-bold text-ink dark:text-foreground">Moderation Queue</h1>
                        <p className="text-sm text-muted">Review and moderate pending idea submissions.</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <ThemeToggle />
                    <Link href="/admin" className="text-accent-dark dark:text-accent hover:underline text-sm font-medium">← Back to Dashboard</Link>
                </div>
            </div>

            <Suspense fallback={<div className="bg-surface p-8 rounded-xl shadow-sm border border-border text-center text-muted">Loading moderation queue...</div>}>
                <ModerationQueueContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}
