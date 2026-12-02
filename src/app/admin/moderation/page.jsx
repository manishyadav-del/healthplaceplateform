'use client';

import React, { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { History, Shield, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatDate } from '@/lib/utils';

export default function AdminModerationPage() {
  const [data, setData] = useState({ auditLogs: [], moderationActions: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('audit'); // audit or moderation

  useEffect(() => {
    async function loadLogs() {
      try {
        const res = await fetch('/api/admin/moderation');
        if (res.ok) {
          const d = await res.json();
          setData(d);
        }
      } catch (err) {
        console.error('Audit fetch error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, []);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Audit Trails & Security Logs
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Immutable audit record of administrative decisions, role adjustments, and moderation events.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-3 px-4 text-sm font-semibold border-b-2 transition ${
              activeTab === 'audit'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            System Audit Trail ({data.auditLogs.length})
          </button>
          <button
            onClick={() => setActiveTab('moderation')}
            className={`pb-3 px-4 text-sm font-semibold border-b-2 transition ${
              activeTab === 'moderation'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Content Moderation Actions ({data.moderationActions.length})
          </button>
        </div>

        {loading ? (
          <LoadingSpinner text="Reading immutable security logs..." />
        ) : activeTab === 'audit' ? (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Timestamp</th>
                    <th className="px-6 py-3">Action</th>
                    <th className="px-6 py-3">Actor (Admin/Staff)</th>
                    <th className="px-6 py-3">Target Entity</th>
                    <th className="px-6 py-3">Payload Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {data.auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3 text-slate-500 whitespace-nowrap">
                        {formatDate(log.createdAt)}
                      </td>
                      <td className="px-6 py-3 font-semibold text-teal-700">{log.action}</td>
                      <td className="px-6 py-3 text-slate-800">
                        {log.user ? `${log.user.name} (${log.user.role})` : 'System'}
                      </td>
                      <td className="px-6 py-3 text-slate-600">
                        {log.entityType} {log.entityId ? `[${log.entityId.slice(0, 8)}]` : ''}
                      </td>
                      <td className="px-6 py-3 text-slate-500 max-w-xs truncate">
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <div className="space-y-3">
            {data.moderationActions.map((item) => (
              <Card key={item.id} className="p-4 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                  <span className="text-rose-600 uppercase font-mono">{item.actionType}</span>
                  <span className="text-slate-400 font-normal">{formatDate(item.createdAt)}</span>
                </div>
                <p className="text-xs text-slate-600">
                  Moderator: <strong>{item.moderator?.name}</strong> • Target: {item.targetType} ({item.targetId})
                </p>
                <p className="text-xs text-slate-500 italic">Reason: {item.reason}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
