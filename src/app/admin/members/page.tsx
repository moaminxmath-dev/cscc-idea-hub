import { connection } from 'next/server';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getMembers, suspendMember, restoreMember } from '@/modules/admin/actions';
import Link from 'next/link';
import { Suspense } from 'react';

async function MembersTableContent({ searchParams }: { searchParams: Promise<{ search?: string; status?: string; page?: string }> }) {
    const sp = await searchParams;
    const search = sp.search || '';
    const status = sp.status || 'all';
    const page = Number(sp.page) || 1;

    const { members } = await getMembers(search, status, page, 20);

    return (
        <div className="card overflow-hidden">
            <table className="table min-w-full divide-y divide-border">
                <thead className="bg-surface-subtle">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Role</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Joined</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-muted uppercase">Actions</th>
                    </tr>
                </thead>
                <tbody className="bg-surface divide-y divide-border">
                    {members.map((m: any) => (
                        <tr key={m.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                                <div className="font-medium text-foreground">@{m.username}</div>
                                <div className="text-sm text-muted">{m.display_name}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-muted uppercase">{m.role}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`badge ${m.account_status === 'active' ? 'badge-approved' : 'badge-rejected'}`}>
                                    {m.account_status}
                                </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-muted">{new Date(m.created_at).toLocaleDateString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                {m.role !== 'admin' && (
                                    m.account_status === 'active' ? (
                                        <form action={async (fd) => {
                                            'use server';
                                            await suspendMember(m.id, (fd.get('reason') as string) || 'Violation of rules');
                                        }} className="inline-flex items-center gap-2">
                                            <input type="text" name="reason" placeholder="Reason..." required className="input !w-auto" />
                                            <button type="submit" className="btn btn-danger">Suspend</button>
                                        </form>
                                    ) : (
                                        <form action={async () => {
                                            'use server';
                                            await restoreMember(m.id);
                                        }}>
                                            <button type="submit" className="btn btn-secondary">Restore</button>
                                        </form>
                                    )
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

async function MemberManagementPageContent({ searchParams }: { searchParams: Promise<{ search?: string; status?: string; page?: string }> }) {
    const sp = await searchParams;
    const search = sp.search || '';
    const status = sp.status || 'all';

    return (
        <main className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Member Management</h1>
                    <p className="text-sm text-muted">Search members and manage account suspensions.</p>
                </div>
                <Link href="/admin" className="text-accent-dark hover:underline text-sm">← Back to Dashboard</Link>
            </div>

            <form method="GET" className="card flex gap-4 !p-4 mb-6">
                <input type="text" name="search" defaultValue={search} placeholder="Search by username..." className="input flex-1" />
                <select name="status" defaultValue={status} className="input !w-auto">
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                </select>
                <button type="submit" className="btn btn-primary">Filter</button>
            </form>

            <MembersTableContent searchParams={searchParams} />
        </main>
    );
}

export default function AdminMembersPage({ searchParams }: { searchParams: Promise<{ search?: string; status?: string; page?: string }> }) {
    return (
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-16 text-center">Loading member management...</div>}>
            <MemberManagementPageContent searchParams={searchParams} />
        </Suspense>
    );
}




