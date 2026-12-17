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
                    <Link href="/" className="text-sm font-medium text-accent-dark hover:underline mb-2 inline-block">
                        ← Back to IdeaHub
                    </Link>
                    <h1 className="text-3xl font-bold">Admin Dashboard</h1>
                    <p className="text-muted mt-1">CSCC IdeaHub Management & Moderation Center</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="card">
                    <h3 className="text-sm font-medium text-muted">Total Members</h3>
                    <p className="text-3xl font-bold mt-2">{stats.members}</p>
                </div>
                <div className="card">
                    <h3 className="text-sm font-medium text-muted">Pending Ideas</h3>
                    <p className="text-3xl font-bold mt-2 text-warning">{stats.ideas.pending}</p>
                </div>
                <div className="card">
                    <h3 className="text-sm font-medium text-muted">Approved Ideas</h3>
                    <p className="text-3xl font-bold mt-2 text-success">{stats.ideas.approved}</p>
                </div>
                <div className="card">
                    <h3 className="text-sm font-medium text-muted">Total Comments & Votes</h3>
                    <p className="text-3xl font-bold mt-2 text-accent-dark">{stats.comments} / {stats.votes}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                <Link href="/admin/ideas" className="card card-hover">
                    <h2 className="text-xl font-semibold mb-2">Moderation Queue</h2>
                    <p className="text-muted text-sm">Review, approve, or reject pending idea submissions.</p>
                </Link>
                <Link href="/admin/members" className="card card-hover">
                    <h2 className="text-xl font-semibold mb-2">Member Management</h2>
                    <p className="text-muted text-sm">Search members, view account statuses, and suspend/restore accounts.</p>
                </Link>
                <Link href="/admin/audit" className="card card-hover">
                    <h2 className="text-xl font-semibold mb-2">Audit Log</h2>
                    <p className="text-muted text-sm">Inspect secure insert-only records of all administrative actions.</p>
                </Link>
                <Link href="/admin/policies" className="card card-hover">
                    <h2 className="text-xl font-semibold mb-2">Policy Settings</h2>
                    <p className="text-muted text-sm">Manage AI moderation policies and versioning rules.</p>
                </Link>
                <Link href="/admin/invitations" className="card card-hover">
                    <h2 className="text-xl font-semibold mb-2">Invitations</h2>
                    <p className="text-muted text-sm">Send invitation links and manage registration codes.</p>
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
