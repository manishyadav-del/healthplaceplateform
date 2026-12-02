'use client';

import React, { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Flag, CheckCircle, XCircle, AlertCircle, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [resolvingId, setResolvingId] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const loadReports = async () => {
    try {
      let url = '/api/admin/reports';
      if (statusFilter) url += `?status=${statusFilter}`;
      const res = await fetch(url);
      if (res.ok) {
        const d = await res.json();
        setReports(d.reports || []);
      }
    } catch (err) {
      console.error('Reports load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [statusFilter]);

  const handleAction = async (reportId, newStatus) => {
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          status: newStatus,
          resolutionNotes: resolutionNotes || `Marked as ${newStatus} by moderator`,
        }),
      });

      if (res.ok) {
        setResolvingId(null);
        setResolutionNotes('');
        loadReports();
      }
    } catch (err) {
      console.error('Action error:', err);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Safety & Moderation Queue
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review reported community posts, comments, and member accounts.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2">
          {['', 'PENDING', 'RESOLVED', 'DISMISSED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st === '' ? 'All Reports' : st}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner text="Retrieving moderation queue..." />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="Moderation queue is clean"
            description="No flagged community content or user reports pending attention."
          />
        ) : (
          <div className="space-y-4">
            {reports.map((r) => (
              <Card key={r.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded uppercase bg-rose-50 text-rose-700 border border-rose-200">
                      Report: {r.targetType}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        r.status === 'PENDING'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : r.status === 'RESOLVED'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>

                  <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Reported by: <strong>{r.reporter?.name || r.reporter?.email}</strong>
                  </p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    Target ID: {r.targetId}
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong>Report Reason:</strong> {r.reason}
                </div>

                {r.resolutionNotes && (
                  <p className="text-xs text-slate-500 italic">
                    Resolution: {r.resolutionNotes}
                  </p>
                )}

                {r.status === 'PENDING' && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      placeholder="Optional moderation notes..."
                      value={resolvingId === r.id ? resolutionNotes : ''}
                      onChange={(e) => {
                        setResolvingId(r.id);
                        setResolutionNotes(e.target.value);
                      }}
                      className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg flex-1 max-w-md"
                    />

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleAction(r.id, 'RESOLVED')}
                        className="gap-1 text-xs"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Resolve & Action
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleAction(r.id, 'DISMISSED')}
                        className="gap-1 text-xs"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Dismiss Report
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
