'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Clock,
  Activity,
  Pill,
  Calendar,
  BookMarked,
  Filter,
  ArrowRight,
  HeartPulse,
  Apple,
  Droplets,
  Moon,
  Target,
  FileText,
  Search,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate, formatDateTime } from '@/lib/utils';

const FILTER_OPTIONS = [
  { value: 'all', label: 'All Activities' },
  { value: 'measurement', label: 'Vitals & BP' },
  { value: 'nutrition', label: 'Nutrition & Food' },
  { value: 'water', label: 'Hydration' },
  { value: 'sleep', label: 'Sleep' },
  { value: 'symptom', label: 'Symptoms' },
  { value: 'medicine', label: 'Medicines' },
  { value: 'medlog', label: 'Doses Taken' },
  { value: 'appointment', label: 'Appointments' },
  { value: 'journal', label: 'Journal' },
  { value: 'goal', label: 'Goals' },
  { value: 'document', label: 'Documents' },
];

export default function HealthTimelinePage() {
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 0, total: 0 });
  const [expandedItems, setExpandedItems] = useState({});

  const loadTimeline = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        type: filterType,
        sortOrder,
        page: String(page),
        limit: '25',
      });
      if (search.trim()) params.set('search', search.trim());
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);

      const res = await fetch(`/api/journey/timeline?${params.toString()}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to load timeline');
      setTimeline(d.timeline || []);
      setPagination(d.pagination || { page: 1, totalPages: 0, total: 0 });
    } catch (err) {
      setError(err.message || 'Timeline fetch error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimeline();
  }, [filterType, search, fromDate, toDate, sortOrder, page]);

  const toggleExpand = (id) => {
    setExpandedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getItemMeta = (type) => {
    switch (type) {
      case 'MEASUREMENT':
        return { icon: HeartPulse, bg: 'bg-teal-500', color: 'text-teal-700 bg-teal-50 border-teal-200' };
      case 'NUTRITION':
        return { icon: Apple, bg: 'bg-amber-500', color: 'text-amber-700 bg-amber-50 border-amber-200' };
      case 'WATER':
        return { icon: Droplets, bg: 'bg-blue-500', color: 'text-blue-700 bg-blue-50 border-blue-200' };
      case 'SLEEP':
        return { icon: Moon, bg: 'bg-purple-500', color: 'text-purple-700 bg-purple-50 border-purple-200' };
      case 'SYMPTOM':
        return { icon: Activity, bg: 'bg-rose-500', color: 'text-rose-700 bg-rose-50 border-rose-200' };
      case 'MEDICINE':
        return { icon: Pill, bg: 'bg-indigo-500', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' };
      case 'MEDLOG':
        return { icon: Pill, bg: 'bg-emerald-500', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
      case 'APPOINTMENT':
        return { icon: Calendar, bg: 'bg-cyan-500', color: 'text-cyan-700 bg-cyan-50 border-cyan-200' };
      case 'JOURNAL':
        return { icon: BookMarked, bg: 'bg-pink-500', color: 'text-pink-700 bg-pink-50 border-pink-200' };
      case 'GOAL':
        return { icon: Target, bg: 'bg-violet-500', color: 'text-violet-700 bg-violet-50 border-violet-200' };
      case 'DOCUMENT':
        return { icon: FileText, bg: 'bg-slate-600', color: 'text-slate-700 bg-slate-100 border-slate-300' };
      default:
        return { icon: Clock, bg: 'bg-slate-500', color: 'text-slate-700 bg-slate-50 border-slate-200' };
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Unified Health Timeline</h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-100 text-teal-800">
              Complete Stream
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Chronological aggregation combining vitals, meals, hydration, sleep, symptoms, medications, appointments, and reflections.
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search timeline (e.g. Omeprazole, Blood Pressure, Dal, Walking, Sleep...)"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-teal-500 shadow-xs"
              />
            </div>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
              title="From date"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 border border-slate-200 rounded-xl text-xs bg-white"
              title="To date"
            />
            <button
              onClick={() => {
                setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                setPage(1);
              }}
              className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold bg-white text-slate-700 hover:bg-slate-50"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setFilterType(opt.value);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  filterType === opt.value
                    ? 'bg-slate-900 text-white font-semibold shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between">
            <span>{error}</span>
            <button onClick={loadTimeline} className="font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {/* Timeline Events */}
        {loading ? (
          <LoadingSpinner text="Building chronological health stream..." />
        ) : timeline.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No events match your filter"
            description="Log vitals, meals, water, sleep, symptoms, or visits to see them stream chronologically."
            actionLabel="View All Activities"
            onAction={() => {
              setFilterType('all');
              setSearch('');
            }}
          />
        ) : (
          <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
            {timeline.map((item, idx) => {
              const meta = getItemMeta(item.type);
              const Icon = meta.icon;
              const isExpanded = expandedItems[item.id || idx];

              return (
                <div key={item.id || idx} className="relative group">
                  {/* Timeline bullet dot */}
                  <div
                    className={`absolute -left-[31px] top-2 w-6 h-6 rounded-full flex items-center justify-center text-white shadow-sm ring-4 ring-slate-50 ${meta.bg}`}
                  >
                    <Icon className="w-3 h-3" />
                  </div>

                  <Card hover className="p-4 sm:p-5 border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider border ${meta.color}`}>
                          {item.type}
                        </span>
                        {item.severity && <SeverityBadge severity={item.severity} />}
                        {item.status && <StatusBadge status={item.status} />}
                      </div>

                      <span className="text-xs text-slate-400 font-medium">
                        {formatDateTime(item.date)}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mb-1">{item.title}</h3>
                    <p className={`text-xs text-slate-600 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                      {item.description}
                    </p>

                    {item.wellnessNotes && (
                      <p className="text-xs text-slate-500 italic mt-1">
                        Habits: {item.wellnessNotes}
                      </p>
                    )}

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                      <button
                        onClick={() => toggleExpand(item.id || idx)}
                        className="text-[11px] text-slate-400 hover:text-slate-600 flex items-center gap-1 font-medium"
                      >
                        {isExpanded ? (
                          <>
                            Less details <ChevronUp className="w-3 h-3" />
                          </>
                        ) : (
                          <>
                            More details <ChevronDown className="w-3 h-3" />
                          </>
                        )}
                      </button>

                      <Link
                        href={item.link}
                        className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                      >
                        Open module <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </Card>
                </div>
              );
            })}

            {pagination.totalPages > 1 && (
              <div className="pt-4 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} events)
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
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
