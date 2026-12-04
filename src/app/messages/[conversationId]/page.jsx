'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ArrowLeft, Send } from 'lucide-react';

export default function ConversationDetailPage() {
  const { conversationId } = useParams();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/community/messages/${conversationId}`, { cache: 'no-store' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Conversation not found');
      setMessages(d.messages || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;
    const res = await fetch(`/api/community/messages/${conversationId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: text.trim() }),
    });
    if (res.ok) {
      const d = await res.json();
      setMessages((prev) => [...prev, d.message]);
      setText('');
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-4">
        <Link
          href="/messages"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#124B35] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> All Conversations
        </Link>

        {loading ? (
          <PageSkeleton />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <Card>
            <CardContent className="p-5 flex flex-col justify-between min-h-[420px] gap-4">
              <div className="space-y-3 overflow-y-auto max-h-[380px]">
                {messages.length === 0 ? (
                  <p className="text-xs text-[#718078]">No messages in this conversation yet.</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="p-3 rounded-xl bg-[#F7F9F7] border border-[#E5ECE7] text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#124B35]">{m.sender?.name}</span>
                        <span className="text-[10px] text-[#718078]">
                          {new Date(m.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-[#17251E]">{m.content}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-3.5 py-2.5 text-sm border border-[#E5ECE7] rounded-lg focus:outline-none focus:border-[#124B35]"
                />
                <Button type="submit" disabled={!text.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
