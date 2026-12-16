import { connection } from 'next/server';
/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any */
import { getModerationQueue, moderateIdea, setFeaturedIdea } from '@/modules/admin/actions';
import Link from 'next/link';
import { Suspense } from 'react';

async function ModerationQueueContent({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    const sp = await searchParams;
    const page = Number(sp.page) || 1;
    const { ideas } = await getModerationQueue(page, 20);

    if (ideas.length === 0) {
        return (
            <div className="bg-white p-8 rounded-lg shadow text-center text-gray-500">
                No pending ideas in the moderation queue.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {ideas.map((idea: any) => (
                <div key={idea.id} className="bg-white p-6 rounded-lg shadow border space-y-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <h2 className="text-xl font-semibold">{idea.title}</h2>
                            <p className="text-xs text-gray-500 mt-1">
                                Submitted by <span className="font-medium text-gray-700">@{idea.profiles?.username || 'unknown'}</span> ({idea.profiles?.display_name}) in <span className="bg-gray-100 px-2 py-0.5 rounded">{idea.categories?.name}</span> on {new Date(idea.created_at).toLocaleDateString()}
                            </p>
                        </div>
                        <span className="bg-yellow-100 text-yellow-800 text-xs px-2.5 py-1 rounded-full font-medium uppercase tracking-wide">
                            {idea.status}
                        </span>
                    </div>

                    <p className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded text-sm">{idea.description}</p>

                    {idea.latest_review ? (
                        <div className={`p-4 rounded-lg border text-sm ${
                            idea.latest_review.ai_recommendation === 'approve' ? 'bg-green-50 border-green-200 text-green-900' :
                            idea.latest_review.ai_recommendation === 'reject' ? 'bg-red-50 border-red-200 text-red-900' :
                            'bg-amber-50 border-amber-200 text-amber-900'
                        }`}>
                            <div className="flex items-center justify-between font-semibold mb-1">
                                <span>AI Recommendation: {idea.latest_review.ai_recommendation.toUpperCase()}</span>
                                <span className="text-xs font-normal opacity-75">Model: {idea.latest_review.model_identifier}</span>
                            </div>
                            <p className="text-xs opacity-90">{idea.latest_review.ai_reason}</p>
                        </div>
                    ) : (
                        <div className="p-3 rounded-lg border bg-gray-50 text-gray-500 text-xs italic">
                            AI evaluation pending or unavailable.
                        </div>
                    )}

                    <div className="flex flex-wrap gap-3 pt-2 border-t">
                        <form action={async (formData) => {
                            'use server';
                            const reason = formData.get('reason') as string || 'Approved by admin';
                            await moderateIdea(idea.id, 'approved', reason);
                        }}>
                            <input type="hidden" name="reason" value="Manually approved" />
                            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-green-700">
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
                                className="border rounded px-3 py-1.5 text-sm"
                            />
                            <button type="submit" className="bg-red-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-red-700">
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
        <main className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Moderation Queue</h1>
                    <p className="text-sm text-gray-600">Review pending submissions. AI recommendation: <span className="italic text-gray-500">Not available (Step 9)</span></p>
                </div>
                <Link href="/admin" className="text-blue-600 hover:underline text-sm">â† Back to Dashboard</Link>
            </div>

            <Suspense fallback={<div className="bg-white p-8 rounded-lg shadow text-center">Loading moderation queue...</div>}>
                <ModerationQueueContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}




