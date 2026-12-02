'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { MessageSquare, Send } from 'lucide-react';

export default function DashboardMessagesPage() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    const res = await fetch('/api/community/messages', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setConversations(d.conversations || []);
      return d.conversations || [];
    }
    return [];
  }, []);

  const openConv = useCallback(async (id) => {
    setActiveId(id);
    const res = await fetch(`/api/community/messages/${id}`, { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setMessages(d.messages || []);
      loadConversations();
    }
  }, [loadConversations]);

  useEffect(() => {
    loadConversations()
      .then((list) => {
        if (list.length > 0) openConv(list[0].id);
      })
      .finally(() => setLoading(false));
  }, [loadConversations, openConv]);

  async function handleSend(e) {
    e.preventDefault();
    if (!activeId || !text.trim()) return;
    const res = await fetch(`/api/community/messages/${activeId}`, {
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
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#17251E] flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-[#124B35]" />
            <span>Messages</span>
          </h1>
          <p className="text-sm text-[#718078] mt-0.5">
            Private 1:1 and group conversations with community peers.
          </p>
        </div>

        {loading ? (
          <PageSkeleton />
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No messages yet"
            description="Start a peer conversation from Communities or Similar Experiences."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-4 space-y-2">
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openConv(c.id)}
                    className={`w-full text-left p-3 rounded-lg text-xs flex justify-between items-center transition-colors ${
                      activeId === c.id
                        ? 'bg-[#E8F5E9] text-[#124B35] font-semibold'
                        : 'hover:bg-[#F7F9F7] text-[#17251E]'
                    }`}
                  >
                    <span className="truncate">
                      {c.title || c.participants.map((p) => p.name).join(', ')}
                    </span>
                    {c.unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#124B35] text-white text-[10px]">
                        {c.unreadCount}
                      </span>
                    )}
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardContent className="p-5 flex flex-col justify-between min-h-[420px] gap-4">
                <div className="space-y-3 overflow-y-auto max-h-[360px]">
                  {messages.map((m) => (
                    <div key={m.id} className="p-3 rounded-xl bg-[#F7F9F7] border border-[#E5ECE7] text-xs space-y-1">
                      <div className="font-bold text-[#124B35]">{m.sender?.name}</div>
                      <div className="text-[#17251E]">{m.content}</div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSend} className="flex gap-2">
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 px-3.5 py-2.5 text-sm border border-[#E5ECE7] rounded-lg focus:outline-none focus:border-[#124B35]"
                  />
                  <Button type="submit" disabled={!activeId || !text.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
