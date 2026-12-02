'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Bell, CheckCheck } from 'lucide-react';

export default function CommunityNotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch('/api/notifications?page=1&limit=30', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setNotifications(d.notifications || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(id) {
    await fetch('/api/notifications', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : {}),
    });
    load();
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Bell className="w-6 h-6 text-teal-600" />
            <span>Community Notifications</span>
          </h1>
          <Button variant="outline" size="sm" onClick={() => markRead()}>
            <CheckCheck className="w-4 h-4 mr-1" /> Mark All Read
          </Button>
        </div>
        {loading ? (
          <LoadingSpinner text="Loading notifications..." />
        ) : notifications.length === 0 ? (
          <Card><CardContent className="p-6 text-sm text-slate-500">No notifications.</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <Card key={n.id} className={n.isRead ? 'opacity-70' : 'border-teal-300'}>
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-slate-900">{n.title}</div>
                    <div className="text-slate-600">{n.message}</div>
                  </div>
                  {!n.isRead && (
                    <Button size="sm" variant="outline" onClick={() => markRead(n.id)}>
                      Mark Read
                    </Button>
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
