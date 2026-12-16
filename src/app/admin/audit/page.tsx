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
        <div className="bg-white rounded-lg shadow border overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actor</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Target</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Details</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 text-sm">
                    {logs.map((log: any) => (
                        <tr key={log.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                                {new Date(log.created_at).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                                @{log.profiles?.username || 'system'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                                <span className="bg-gray-100 px-2 py-0.5 rounded font-mono text-xs">{log.action}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                                {log.target_type} ({log.target_id?.substring(0, 8)}...)
                            </td>
                            <td className="px-6 py-4 text-gray-500 font-mono text-xs max-w-xs truncate">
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
                    <p className="text-sm text-gray-600">Secure insert-only record of administrative actions.</p>
                </div>
                <Link href="/admin" className="text-blue-600 hover:underline text-sm">â† Back to Dashboard</Link>
            </div>

            <Suspense fallback={<div className="bg-white p-8 rounded-lg shadow text-center">Loading audit log...</div>}>
                <AuditLogContent searchParams={searchParams} />
            </Suspense>
        </main>
    );
}



