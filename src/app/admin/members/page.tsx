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
        <div className="bg-white rounded-lg shadow border overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {members.map((m: any) => (
                        <tr key={m.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                                <div className="font-medium text-gray-900">@{m.username}</div>
                                <div className="text-sm text-gray-500">{m.display_name}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 uppercase">{m.role}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${m.account_status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                    {m.account_status}
                                </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(m.created_at).toLocaleDateString()}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                {m.role !== 'admin' && (
                                    m.account_status === 'active' ? (
                                        <form action={async (fd) => {
                                            'use server';
                                            await suspendMember(m.id, (fd.get('reason') as string) || 'Violation of rules');
                                        }} className="inline-flex items-center gap-2">
                                            <input type="text" name="reason" placeholder="Reason..." required className="border rounded px-2 py-1 text-xs" />
                                            <button type="submit" className="text-red-600 hover:text-red-900">Suspend</button>
                                        </form>
                                    ) : (
                                        <form action={async () => {
                                            'use server';
                                            await restoreMember(m.id);
                                        }}>
                                            <button type="submit" className="text-green-600 hover:text-green-900">Restore</button>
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
                    <p className="text-sm text-gray-600">Search members and manage account suspensions.</p>
                </div>
                <Link href="/admin" className="text-blue-600 hover:underline text-sm">â† Back to Dashboard</Link>
            </div>

            <form method="GET" className="flex gap-4 mb-6 bg-white p-4 rounded-lg shadow border">
                <input type="text" name="search" defaultValue={search} placeholder="Search by username..." className="border rounded px-3 py-2 text-sm flex-1" />
                <select name="status" defaultValue={status} className="border rounded px-3 py-2 text-sm">
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                </select>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-medium hover:bg-blue-700">Filter</button>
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




