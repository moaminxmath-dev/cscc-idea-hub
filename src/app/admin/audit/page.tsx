import { connection } from 'next/server';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getAuditLog } from '@/modules/admin/actions';
import Link from 'next/link';
import { Suspense } from 'react';

async function AuditLogContent({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    const sp = await searchParams;
    const page = Number(sp.page) || 1;
    const { logs } = await getAuditLog(page, 20);

    return (
        <div className="card overflow-hidden">
            <table className="table min-w-full divide-y divide-border">
                <thead className="bg-surface-subtle">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Timestamp</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Actor</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Action</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Target</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted uppercase">Details</th>
                    </tr>
                </thead>
                <tbody className="bg-surface divide-y divide-border text-sm">
                    {logs.map((log: any) => (
                        <tr key={log.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-muted">
                                {new Date(log.created_at).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap font-medium text-foreground">
                                @{log.profiles?.username || 'system'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                                <span className="bg-surface-subtle px-2 py-0.5 rounded font-mono text-xs">{log.action}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-muted">
                                {log.target_type} ({log.target_id?.substring(0, 8)}...)
                            </td>
                            <td className="px-6 py-4 text-muted font-mono text-xs max-w-xs truncate">
                                {JSON.stringify(log.details)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
    await connection();
    return (
        <main className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Audit Log</h1>
                    <p className="text-sm text-muted">Secure insert-only record of administrative actions.</p>
                </div>
                <Link href="/admin" className="text-accent-dark hover:underline text-sm">← Back to Dashboard</Link>
            </div>

            <Suspense fallback={<div className="card text-center">Loading audit log...</div>}>
                <AuditLogContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}



