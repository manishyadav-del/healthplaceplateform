'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Activity,
  Apple,
  Droplets,
  Moon,
  Calendar,
  BookMarked,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatDateTime } from '@/lib/utils';

const TYPE_META = {
  MEASUREMENT: { label: 'Measurements', icon: Activity, badge: 'bg-teal-50 text-teal-700' },
  NUTRITION: { label: 'Nutrition', icon: Apple, badge: 'bg-amber-50 text-amber-700' },
  WATER: { label: 'Hydration', icon: Droplets, badge: 'bg-blue-50 text-blue-700' },
  SLEEP: { label: 'Sleep', icon: Moon, badge: 'bg-purple-50 text-purple-700' },
  APPOINTMENT: { label: 'Appointments', icon: Calendar, badge: 'bg-cyan-50 text-cyan-700' },
  JOURNAL: { label: 'Journal', icon: BookMarked, badge: 'bg-indigo-50 text-indigo-700' },
};

export function RecentActivityFeed() {
  const [items, setItems] = useState([]);
  const [filterType, setFilterType] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchActivity = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({
        type: filterType,
        page: String(page),
        limit: '8',
      });
      const res = await fetch(`/api/dashboard/recent-activity?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load recent activity');
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, totalPages: 0, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterType, page]);

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  return (
    <Card>
      <CardHeader className="py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-teal-600" />
          <CardTitle className="text-sm font-bold text-slate-900">Recent Health Activity</CardTitle>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {['ALL', 'MEASUREMENT', 'NUTRITION', 'WATER', 'SLEEP', 'APPOINTMENT', 'JOURNAL'].map((t) => (
            <button
              key={t}
              onClick={() => {
                setFilterType(t);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-md font-semibold transition ${
                filterType === t ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t === 'ALL' ? 'All' : TYPE_META[t]?.label || t}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {loading ? (
          <div className="py-10 flex justify-center">
            <LoadingSpinner text="Loading recent activity..." />
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-rose-600">
            {error}{' '}
            <button onClick={fetchActivity} className="underline font-semibold ml-2">
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 italic">
            No recent activity recorded yet. Start logging measurements, meals, water, or sleep.
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {items.map((ev) => {
                const meta = TYPE_META[ev.type] || TYPE_META.MEASUREMENT;
                const Icon = meta.icon;
                return (
                  <div key={ev.id} className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-50/50 transition">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${meta.badge}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 text-sm truncate capitalize">
                            {ev.title}
                          </span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            {ev.categoryLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ev.valueSummary} • {formatDateTime(ev.timestamp)}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={ev.href}
                      className="text-xs font-semibold text-teal-600 hover:underline flex items-center gap-1 flex-shrink-0 ml-3"
                    >
                      Open <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                );
              })}
            </div>

            {pagination.totalPages > 1 && (
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
