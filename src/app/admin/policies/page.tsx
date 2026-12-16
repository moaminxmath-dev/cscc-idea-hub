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
                    <p className="text-sm text-gray-600">Create and version AI moderation policies, and set the active policy.</p>
                </div>
                <Link href="/admin" className="text-blue-600 hover:underline text-sm">← Back to Dashboard</Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="bg-white p-6 rounded-lg shadow border lg:col-span-1">
                    <h2 className="text-lg font-semibold mb-4">Create New Policy Version</h2>
                    <form action={async (formData) => {
                        'use server';
                        const text = formData.get('policyText') as string;
                        if (text) {
                            await createPolicyVersion(text);
                        }
                    }} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Policy Text</label>
                            <textarea 
                                name="policyText" 
                                rows={10} 
                                required
                                placeholder="Enter moderation policy guidelines..." 
                                className="w-full border rounded p-2 text-sm font-mono"
                            />
                        </div>
                        <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded text-sm font-medium hover:bg-blue-700">
                            Create Version
                        </button>
                    </form>
                </div>

                <div className="bg-white p-6 rounded-lg shadow border lg:col-span-2 space-y-4">
                    <h2 className="text-lg font-semibold">Policy History & Versions</h2>
                    {policies.length === 0 ? (
                        <p className="text-gray-500 text-sm">No policies defined.</p>
                    ) : (
                        <div className="space-y-4">
                            {policies.map((p: any) => (
                                <div key={p.id} className={`p-4 rounded border ${p.is_active ? 'border-green-500 bg-green-50/30' : 'border-gray-200 bg-gray-50'}`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-lg">Version {p.version}</span>
                                            {p.is_active ? (
                                                <span className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded font-semibold uppercase">Active</span>
                                            ) : (
                                                <span className="bg-gray-200 text-gray-700 text-xs px-2 py-0.5 rounded uppercase">Inactive</span>
                                            )}
                                        </div>
                                        {!p.is_active && (
                                            <form action={async () => {
                                                'use server';
                                                await activatePolicy(p.id);
                                            }}>
                                                <button type="submit" className="bg-green-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-green-700">
                                                    Activate
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-500 mb-2">Created by @{p.profiles?.username || 'admin'} on {new Date(p.created_at).toLocaleString()}</p>
                                    <pre className="text-xs text-gray-700 whitespace-pre-wrap bg-white p-3 rounded border font-sans max-h-40 overflow-y-auto">{p.policy_text}</pre>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}



