'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ShieldAlert } from 'lucide-react';

export default function CommunityModerationPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch('/api/community/moderation', { cache: 'no-store' });
    if (!res.ok) {
      setError('Moderator or Admin privileges are required to access this queue.');
      setLoading(false);
      return;
    }
    const d = await res.json();
    setReports(d.reports || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAction(report, actionType) {
    await fetch('/api/community/moderation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reportId: report.id,
        actionType,
        targetType: report.targetType,
        targetId: report.targetId,
        reason: `Moderator action (${actionType}) on ${report.category} report`,
      }),
    });
    load();
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <ShieldAlert className="w-6 h-6 text-rose-600" />
          <span>Community Safety & Moderation Queue</span>
        </h1>
        {loading ? (
          <LoadingSpinner text="Loading moderation queue..." />
        ) : error ? (
          <Card><CardContent className="p-6 text-sm text-rose-600">{error}</CardContent></Card>
        ) : reports.length === 0 ? (
          <Card><CardContent className="p-6 text-sm text-slate-500">No reports in queue.</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800">{r.category}</span>
                      <span className="font-semibold text-slate-800">{r.targetType}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">{r.status}</span>
                    </div>
                    <p className="text-slate-600">{r.reason}</p>
                  </div>
                  {r.status === 'PENDING' && (
                    <div className="flex gap-2">
                      {r.targetType === 'POST' && (
                        <Button size="sm" variant="outline" onClick={() => handleAction(r, 'REMOVE_POST')}>
                          Remove Post
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => handleAction(r, 'APPROVE_CONTENT')}>
                        Dismiss
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
