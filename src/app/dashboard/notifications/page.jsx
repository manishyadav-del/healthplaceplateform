'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Bell, CheckCheck, Calendar, Users, Info, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const d = await res.json();
        setNotifications(d.notifications || []);
      }
    } catch (err) {
      console.error('Notifications error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAllRead = async () => {
    try {
      const res = await fetch('/api/notifications', { method: 'PUT' });
      if (res.ok) {
        loadNotifications();
      }
    } catch (err) {
      console.error('Mark read error:', err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Notifications</h1>
            <p className="text-sm text-slate-500 mt-1">
              Appointment reminders, community replies, and health goal milestones.
            </p>
          </div>
          {notifications.some((n) => !n.isRead) && (
            <Button variant="outline" size="sm" onClick={markAllRead} className="gap-1.5">
              <CheckCheck className="w-4 h-4 text-teal-600" />
              Mark All as Read
            </Button>
          )}
        </div>

        {loading ? (
          <LoadingSpinner text="Loading notifications..." />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="All caught up!"
            description="You don't have any unread health alerts or appointment notices."
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => (
              <Card
                key={item.id}
                className={`p-4 flex items-start gap-3.5 transition ${
                  item.isRead ? 'bg-white' : 'bg-teal-50/40 border-teal-200'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    item.type === 'APPOINTMENT_REMINDER'
                      ? 'bg-blue-100 text-blue-700'
                      : item.type === 'COMMUNITY'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-teal-100 text-teal-700'
                  }`}
                >
                  {item.type === 'APPOINTMENT_REMINDER' && <Calendar className="w-4 h-4" />}
                  {item.type === 'COMMUNITY' && <Users className="w-4 h-4" />}
                  {item.type === 'SYSTEM' && <Info className="w-4 h-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{item.title}</h3>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-2">{item.message}</p>

                  {item.link && (
                    <Link
                      href={item.link}
                      className="text-xs font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1"
                    >
                      View Details →
                    </Link>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
