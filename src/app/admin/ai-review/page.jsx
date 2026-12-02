'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Bot, RefreshCw, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function AdminAiReviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const loadReview = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/ai-review', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setData(json.aiReview);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReview();
  }, [loadReview]);

  async function handleSyncKnowledge() {
    setSyncing(true);
    try {
      await fetch('/api/admin/ai-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'syncKnowledgeBase' }),
      });
      await loadReview();
    } finally {
      setSyncing(false);
    }
  }

  async function handleResolve(feedbackId) {
    const res = await fetch('/api/admin/ai-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'resolveFeedback', feedbackId }),
    });
    if (res.ok) loadReview();
  }

  if (loading) {
    return (
      <AdminLayout>
        <LoadingSpinner text="Loading AI quality & safety metrics..." />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <Bot className="w-6 h-6 text-teal-600" />
              <span>AI Assistant Quality & Safety Review</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Aggregate usage, token cost metrics, and reported AI responses (private health data excluded).
            </p>
          </div>
          <Button onClick={handleSyncKnowledge} disabled={syncing} className="flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Published Knowledge Base'}</span>
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Conversations</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data?.totalConversations ?? 0}</p>
          </Card>
          <Card className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Indexed Chunks</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data?.knowledgeChunks ?? 0}</p>
            <p className="text-[11px] text-teal-600 mt-0.5">PUBLISHED only</p>
          </Card>
          <Card className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Tokens</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {(data?.totalPromptTokens ?? 0) + (data?.totalCompletionTokens ?? 0)}
            </p>
          </Card>
          <Card className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Avg Latency</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data?.avgLatencyMs ?? 0} ms</p>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Reported AI Responses ({(data?.reportedFeedback || []).length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!(data?.reportedFeedback || []).length ? (
              <p className="text-sm text-slate-500">No flagged AI responses.</p>
            ) : (
              <div className="space-y-3">
                {data.reportedFeedback.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                          {item.feedbackType}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          {item.status}
                        </span>
                        <span className="text-slate-500">Provider: {item.message?.provider}</span>
                      </div>
                      {item.comment && <p className="text-slate-700">Note: {item.comment}</p>}
                    </div>
                    {item.status !== 'RESOLVED' && (
                      <Button size="sm" variant="outline" onClick={() => handleResolve(item.id)}>
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mark Resolved
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
