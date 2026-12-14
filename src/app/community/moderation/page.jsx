'use client';

import { useState, useEffect, useCallback } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { ShieldAlert } from 'lucide-react';

export default function CommunityModerationPage() {
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/community/moderation', { cache: 'no-store' });
      if (!res.ok) {
        setError('Moderator or Admin privileges are required to access this queue.');
        return;
      }
      const d = await res.json();
      setReports(d.reports || []);
    } catch {
      setError('Failed to load moderation queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAction(report, actionType) {
    const res = await fetch('/api/community/moderation', {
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
    if (res.ok) {
      addToast(`Action recorded: ${actionType}`);
      load();
    } else {
      addToast('Failed to apply moderation action', 'error');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <h1 className="text-2xl font-extrabold text-[#17251E] flex items-center gap-2.5">
          <ShieldAlert className="w-6 h-6 text-[#D9534F]" aria-hidden="true" />
          <span>Community Safety &amp; Moderation Queue</span>
        </h1>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="Moderation queue is clear"
            description="No community reports are currently waiting for review."
          />
        ) : (
          <div className="space-y-3">
            {reports.map((r) => (
              <Card key={r.id} className="rounded-xl">
                <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="danger">{r.category}</Badge>
                      <span className="font-semibold text-[#17251E]">{r.targetType}</span>
                      <Badge variant="neutral">{r.status}</Badge>
                    </div>
                    <p className="text-[#5E7066]">{r.reason}</p>
                  </div>
                  {r.status === 'PENDING' && (
                    <div className="flex gap-2 shrink-0">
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
