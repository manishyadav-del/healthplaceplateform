'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { MessageSquare, Send } from 'lucide-react';

export default function CommunityMessagesPage() {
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
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-4">
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-teal-600" />
          <span>Direct & Group Messages</span>
        </h1>
        {loading ? (
          <LoadingSpinner text="Loading conversations..." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-4 space-y-2">
                {conversations.length === 0 ? (
                  <p className="text-xs text-slate-500">No conversations yet.</p>
                ) : (
                  conversations.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openConv(c.id)}
                      className={`w-full text-left p-2.5 rounded-lg text-xs flex justify-between items-center ${
                        activeId === c.id ? 'bg-teal-50 border border-teal-200 font-semibold' : 'hover:bg-slate-100'
                      }`}
                    >
                      <span className="truncate">
                        {c.title || c.participants.map((p) => p.name).join(', ')}
                      </span>
                      {c.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-teal-600 text-white text-[10px]">
                          {c.unreadCount}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
            <Card className="md:col-span-2">
              <CardContent className="p-4 flex flex-col justify-between min-h-[400px] gap-4">
                <div className="space-y-3 overflow-y-auto max-h-[340px]">
                  {messages.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-lg bg-slate-100 text-xs space-y-1">
                      <div className="font-bold text-slate-800">{m.sender?.name}</div>
                      <div className="text-slate-700">{m.content}</div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSend} className="flex gap-2">
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Write a supportive message..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <Button type="submit" disabled={!activeId || !text.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
