'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Compass, ArrowRight, ShieldCheck } from 'lucide-react';

const JOURNEY_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'conditions', label: 'Conditions' },
  { id: 'measurements', label: 'Measurements' },
  { id: 'symptoms', label: 'Symptoms' },
  { id: 'medicines', label: 'Medications' },
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'hydration', label: 'Hydration' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'journal', label: 'Journal' },
  { id: 'documents', label: 'Documents' },
  { id: 'goals', label: 'Health Goals' },
];

export default function HealthJourneyPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [sectionData, setSectionData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJourney = useCallback(async () => {
    setError('');
    try {
      const [ovRes, tlRes] = await Promise.all([
        fetch('/api/dashboard/overview', { cache: 'no-store' }),
        fetch('/api/journey/timeline?limit=25', { cache: 'no-store' }),
      ]);
      if (!ovRes.ok) throw new Error('Failed to load My Health Journey');
      setOverview(await ovRes.json());
      if (tlRes.ok) {
        const tlJson = await tlRes.json();
        setTimeline(tlJson.timeline || tlJson.events || []);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJourney();
  }, [loadJourney]);

  useEffect(() => {
    const endpointMap = {
      conditions: ['/api/journey/conditions', 'conditions'],
      measurements: ['/api/journey/measurements?limit=15', 'measurements'],
      symptoms: ['/api/journey/symptoms?limit=15', 'symptoms'],
      medicines: ['/api/journey/medicines', 'medicines'],
      nutrition: ['/api/journey/nutrition?limit=15', 'entries'],
      hydration: ['/api/journey/water?limit=15', 'entries'],
      sleep: ['/api/journey/sleep?limit=15', 'records'],
      appointments: ['/api/journey/appointments', 'appointments'],
      journal: ['/api/journey/journal?limit=15', 'entries'],
      documents: ['/api/journey/documents', 'documents'],
      goals: ['/api/journey/goals', 'goals'],
    };
    if (!endpointMap[activeTab]) return;
    const [url, key] = endpointMap[activeTab];
    fetch(url, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => setSectionData(d[key] || d.items || []))
      .catch(() => setSectionData([]));
  }, [activeTab]);

  if (loading) {
    return (
      <DashboardLayout>
        <PageSkeleton />
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <ErrorState message={error} onRetry={loadJourney} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#17251E] flex items-center gap-2">
              <Compass className="w-6 h-6 text-[#124B35]" />
              <span>My Health Journey</span>
            </h1>
            <p className="text-sm text-[#718078] mt-0.5">
              Unified, private overview of your complete personal health history.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F5E9] text-[#124B35] text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" /> Private by Default
          </div>
        </div>

        <Tabs items={JOURNEY_TABS} activeId={activeTab} onChange={setActiveTab} />

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader><CardTitle>Journey Summary</CardTitle></CardHeader>
              <CardContent className="text-sm text-[#718078] space-y-2">
                <p>{overview?.journey?.overview || 'No journey summary added yet.'}</p>
                {overview?.journey?.allergies && (
                  <p className="text-xs text-[#17251E]">
                    <strong>Allergies:</strong> {overview.journey.allergies}
                  </p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Active Tracking Counts</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F7F9F7]">
                  <div className="text-[#718078]">Symptoms</div>
                  <div className="text-lg font-bold text-[#17251E]">{overview?.summary?.symptomsCount ?? 0}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F9F7]">
                  <div className="text-[#718078]">Medications</div>
                  <div className="text-lg font-bold text-[#17251E]">{overview?.summary?.activeMedicinesCount ?? 0}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F9F7]">
                  <div className="text-[#718078]">Appointments</div>
                  <div className="text-lg font-bold text-[#17251E]">{overview?.summary?.upcomingAppointmentsCount ?? 0}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F9F7]">
                  <div className="text-[#718078]">Active Goals</div>
                  <div className="text-lg font-bold text-[#17251E]">{overview?.summary?.activeGoalsCount ?? 0}</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Recent Documents</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-xs">
                {(overview?.recentDocuments || []).length === 0 ? (
                  <p className="text-[#718078]">No documents uploaded yet.</p>
                ) : (
                  overview.recentDocuments.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between py-1 border-b border-[#E5ECE7] last:border-0">
                      <span className="font-medium text-[#17251E] truncate">{doc.title}</span>
                      <Badge variant="primary">{doc.category}</Badge>
                    </div>
                  ))
                )}
                <Link href="/dashboard/documents" className="inline-flex items-center gap-1 text-[#1D7650] font-semibold pt-2 hover:underline">
                  Open Document Vault <ArrowRight className="w-3 h-3" />
                </Link>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'timeline' && (
          <Card>
            <CardHeader><CardTitle>Unified Health Timeline</CardTitle></CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <p className="text-sm text-[#718078]">No timeline events recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {timeline.map((ev) => (
                    <div key={ev.id} className="p-3.5 rounded-xl border border-[#E5ECE7] bg-[#F7F9F7]/50 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-bold text-[#124B35] uppercase mr-2">{ev.type}</span>
                        <span className="font-semibold text-[#17251E]">{ev.title}</span>
                        {(ev.description || ev.summary) && (
                          <p className="text-[#718078] mt-0.5">{ev.description || ev.summary}</p>
                        )}
                      </div>
                      <span className="text-[#718078] shrink-0">
                        {new Date(ev.date || ev.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab !== 'overview' && activeTab !== 'timeline' && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="capitalize">{activeTab} History</CardTitle>
              <Link
                href={
                  activeTab === 'medicines'
                    ? '/dashboard/medications'
                    : activeTab === 'hydration'
                      ? '/dashboard/hydration'
                      : `/dashboard/${activeTab}`
                }
              >
                <Button size="sm" variant="secondary">
                  Manage {activeTab} <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {sectionData.length === 0 ? (
                <p className="text-sm text-[#718078]">No {activeTab} records found.</p>
              ) : (
                <div className="divide-y divide-[#E5ECE7]">
                  {sectionData.map((row) => (
                    <div key={row.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#17251E] truncate">
                          {row.title || row.name || row.condition?.name || row.foodName || row.type || row.beverageType || 'Record'}
                        </div>
                        <div className="text-[#718078] truncate">
                          {row.condition?.category && `${row.condition.category} • ${row.isPublicOnProfile ? 'Shared on Profile' : 'Private'}`}
                          {row.value !== undefined && `${row.value} ${row.unit || ''}`}
                          {row.calories !== undefined && `${Math.round(row.calories)} kcal`}
                          {row.amountMl !== undefined && `${row.amountMl} ml`}
                          {row.durationMinutes !== undefined && `${(row.durationMinutes / 60).toFixed(1)} hrs`}
                          {row.dosage && `${row.dosage} • ${row.frequency}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {row.status && <StatusBadge status={row.status} />}
                        <span className="text-[#718078]">
                          {new Date(
                            row.recordedAt || row.loggedAt || row.onsetDate || row.appointmentDate || row.entryDate || row.createdAt
                          ).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
