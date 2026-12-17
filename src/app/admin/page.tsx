/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { connection } from 'next/server';
import { getStats } from '@/modules/admin/actions';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
async function AdminDashboardContent() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');

    const { data: profile } = await supabase.from('profiles').select('role, account_status').eq('id', user.id).single();
    if (!profile || profile.role !== 'admin' || profile.account_status !== 'active') {
        redirect('/');
    }

    const stats = await getStats();

    return (
        <main className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <Link href="/" className="text-sm font-medium text-emerald-600 hover:underline mb-2 inline-block">
                        ← Back to IdeaHub
                    </Link>
                    <h1 className="text-3xl font-bold">Admin Dashboard</h1>
                    <p className="text-gray-600 mt-1">CSCC IdeaHub Management & Moderation Center</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="bg-white p-6 rounded-lg shadow border">
                    <h3 className="text-sm font-medium text-gray-500">Total Members</h3>
                    <p className="text-3xl font-bold mt-2">{stats.members}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border">
                    <h3 className="text-sm font-medium text-gray-500">Pending Ideas</h3>
                    <p className="text-3xl font-bold mt-2 text-yellow-600">{stats.ideas.pending}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border">
                    <h3 className="text-sm font-medium text-gray-500">Approved Ideas</h3>
                    <p className="text-3xl font-bold mt-2 text-green-600">{stats.ideas.approved}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow border">
                    <h3 className="text-sm font-medium text-gray-500">Total Comments & Votes</h3>
                    <p className="text-3xl font-bold mt-2 text-blue-600">{stats.comments} / {stats.votes}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                <Link href="/admin/ideas" className="bg-white p-6 rounded-lg shadow border hover:shadow-md transition">
                    <h2 className="text-xl font-semibold mb-2">Moderation Queue</h2>
                    <p className="text-gray-600 text-sm">Review, approve, or reject pending idea submissions.</p>
                </Link>
                <Link href="/admin/members" className="bg-white p-6 rounded-lg shadow border hover:shadow-md transition">
                    <h2 className="text-xl font-semibold mb-2">Member Management</h2>
                    <p className="text-gray-600 text-sm">Search members, view account statuses, and suspend/restore accounts.</p>
                </Link>
                <Link href="/admin/audit" className="bg-white p-6 rounded-lg shadow border hover:shadow-md transition">
                    <h2 className="text-xl font-semibold mb-2">Audit Log</h2>
                    <p className="text-gray-600 text-sm">Inspect secure insert-only records of all administrative actions.</p>
                </Link>
                <Link href="/admin/policies" className="bg-white p-6 rounded-lg shadow border hover:shadow-md transition">
                    <h2 className="text-xl font-semibold mb-2">Policy Settings</h2>
                    <p className="text-gray-600 text-sm">Manage AI moderation policies and versioning rules.</p>
                </Link>
                <Link href="/admin/invitations" className="bg-white p-6 rounded-lg shadow border hover:shadow-md transition">
                    <h2 className="text-xl font-semibold mb-2">Invitations</h2>
                    <p className="text-gray-600 text-sm">Send invitation links and manage registration codes.</p>
                </Link>
            </div>
        </main>
    );
}

export default function AdminDashboardPage() {
    return (
        <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-16 text-center">Loading admin dashboard...</div>}>
            <AdminDashboardContent />
        </Suspense>
    );
}
