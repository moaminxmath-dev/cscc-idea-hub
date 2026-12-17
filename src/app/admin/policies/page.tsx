import { connection } from 'next/server';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPolicies, createPolicyVersion, activatePolicy } from '@/modules/ai-moderation/actions';
import Link from 'next/link';

export default async function AdminPoliciesPage() {
    await connection();
    const policies = await getPolicies();

    return (
        <main className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Moderation Policies</h1>
                    <p className="text-sm text-muted">Create and version AI moderation policies, and set the active policy.</p>
                </div>
                <Link href="/admin" className="text-accent-dark hover:underline text-sm">← Back to Dashboard</Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="card lg:col-span-1">
                    <h2 className="text-lg font-semibold mb-4">Create New Policy Version</h2>
                    <form action={async (formData) => {
                        'use server';
                        const text = formData.get('policyText') as string;
                        if (text) {
                            await createPolicyVersion(text);
                        }
                    }} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-muted mb-1">Policy Text</label>
                            <textarea 
                                name="policyText" 
                                rows={10} 
                                required
                                placeholder="Enter moderation policy guidelines..." 
                                className="input font-mono text-sm w-full"
                            />
                        </div>
                        <button type="submit" className="btn btn-primary w-full">
                            Create Version
                        </button>
                    </form>
                </div>

                <div className="card space-y-4 lg:col-span-2">
                    <h2 className="text-lg font-semibold">Policy History & Versions</h2>
                    {policies.length === 0 ? (
                        <p className="text-muted text-sm">No policies defined.</p>
                    ) : (
                        <div className="space-y-4">
                            {policies.map((p: any) => (
                                <div key={p.id} className={`p-4 rounded border ${p.is_active ? 'border-success bg-success-bg/30' : 'border-border bg-surface-subtle'}`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-lg">Version {p.version}</span>
                                            {p.is_active ? (
                                                <span className="badge badge-approved">Active</span>
                                            ) : (
                                                <span className="badge badge-archived">Inactive</span>
                                            )}
                                        </div>
                                        {!p.is_active && (
                                            <form action={async () => {
                                                'use server';
                                                await activatePolicy(p.id);
                                            }}>
                                                <button type="submit" className="btn btn-primary">
                                                    Activate
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted mb-2">Created by @{p.profiles?.username || 'admin'} on {new Date(p.created_at).toLocaleString()}</p>
                                    <pre className="card overflow-y-auto">{p.policy_text}</pre>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}



