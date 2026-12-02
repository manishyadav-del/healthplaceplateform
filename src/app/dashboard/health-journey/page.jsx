'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  HeartPulse,
  Activity,
  Pill,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Edit,
  Save,
  Compass,
  Scale,
  Apple,
  Droplets,
  Moon,
  BookMarked,
  FileText,
  Target,
  FileSpreadsheet,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

const JOURNEY_MODULES = [
  {
    title: 'Health Measurements',
    description: 'Track weight, blood pressure, glucose, resting pulse, and body composition.',
    href: '/dashboard/measurements',
    icon: Scale,
    color: 'text-teal-600 bg-teal-50',
    tag: 'Vitals',
  },
  {
    title: 'Nutrition Tracking',
    description: 'Daily food log with Indian culinary staples, calorie counting, and macro targets.',
    href: '/dashboard/nutrition',
    icon: Apple,
    color: 'text-emerald-600 bg-emerald-50',
    tag: 'Macros',
  },
  {
    title: 'Water Intake',
    description: 'Hydration tracking with quick one-click logs and fluid restriction guidelines.',
    href: '/dashboard/water',
    icon: Droplets,
    color: 'text-blue-600 bg-blue-50',
    tag: 'Hydration',
  },
  {
    title: 'Sleep Monitoring',
    description: 'Bedtime and wake time logging, automatic duration, and restorative quality.',
    href: '/dashboard/sleep',
    icon: Moon,
    color: 'text-purple-600 bg-purple-50',
    tag: 'Rest',
  },
  {
    title: 'Symptom Tracker',
    description: 'Log active symptoms, body locations, 1-10 severity scale, and suspected triggers.',
    href: '/dashboard/symptoms',
    icon: Activity,
    color: 'text-rose-600 bg-rose-50',
    tag: 'Clinical',
  },
  {
    title: 'Medicines & Doses',
    description: 'Prescription schedules, adherence percentages, and side effect reporting.',
    href: '/dashboard/medicines',
    icon: Pill,
    color: 'text-indigo-600 bg-indigo-50',
    tag: 'Medications',
  },
  {
    title: 'Doctor Appointments',
    description: 'Manage clinic visits, consultation prep questions, and follow-up tracking.',
    href: '/dashboard/appointments',
    icon: Calendar,
    color: 'text-cyan-600 bg-cyan-50',
    tag: 'Visits',
  },
  {
    title: 'Unified Health Timeline',
    description: 'Chronological timeline aggregating all vital logs, visits, and reflections.',
    href: '/dashboard/timeline',
    icon: Clock,
    color: 'text-amber-600 bg-amber-50',
    tag: 'History',
  },
  {
    title: 'Health Journal',
    description: 'Daily mental wellness entries, subjective mood vitals, and lifestyle notes.',
    href: '/dashboard/journal',
    icon: BookMarked,
    color: 'text-pink-600 bg-pink-50',
    tag: 'Reflections',
  },
  {
    title: 'Document Vault',
    description: 'Private encrypted storage for blood panels, ultrasound scans, and discharge summaries.',
    href: '/dashboard/documents',
    icon: FileText,
    color: 'text-slate-600 bg-slate-100',
    tag: 'Vault',
  },
  {
    title: 'Health Reports',
    description: 'Generate printable clinical summaries and CSV datasets for medical consultations.',
    href: '/dashboard/reports',
    icon: FileSpreadsheet,
    color: 'text-teal-700 bg-teal-100/60',
    tag: 'Export',
  },
  {
    title: 'Wellness Goals',
    description: 'Personal lifestyle milestones with interactive progress bars and habit badges.',
    href: '/dashboard/goals',
    icon: Target,
    color: 'text-violet-600 bg-violet-50',
    tag: 'Milestones',
  },
];

export default function HealthJourneyOverviewPage() {
  const [journey, setJourney] = useState({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    overview: '',
    allergies: '',
    emergencyNotes: '',
    bloodGroup: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadJourney() {
      try {
        const res = await fetch('/api/profile');
        if (res.ok) {
          const d = await res.json();
          setJourney(d.journey || {});
          setForm({
            overview: d.journey?.overview || '',
            allergies: d.journey?.allergies || '',
            emergencyNotes: d.journey?.emergencyNotes || '',
            bloodGroup: d.profile?.bloodGroup || '',
          });
        }
      } catch (err) {
        console.error('Journey load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadJourney();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bloodGroup: form.bloodGroup,
        }),
      });
      if (res.ok) {
        setEditing(false);
      }
    } catch (err) {
      console.error('Save error:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner text="Loading your health journey workspace..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Workspace Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-6 h-6 text-teal-600" />
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                My Health Journey Workspace
              </h1>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Centralized command center for recording, organizing, reviewing, and exporting your health data.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/reports">
              <Button variant="outline" size="sm">
                <FileSpreadsheet className="w-4 h-4 mr-1.5" />
                Export Report
              </Button>
            </Link>
            <Button
              variant={editing ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                if (editing) handleSave();
                else setEditing(true);
              }}
              loading={saving}
              className="gap-1.5"
            >
              {editing ? (
                <>
                  <Save className="w-4 h-4" />
                  Save Summary
                </>
              ) : (
                <>
                  <Edit className="w-4 h-4" />
                  Edit Medical Baseline
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Clinical Baseline Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-5 border-slate-200">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Blood Group
            </span>
            <p className="text-2xl font-extrabold text-slate-900">
              {form.bloodGroup || 'Not Recorded'}
            </p>
            <p className="text-xs text-slate-400 mt-1">Essential for clinical interventions</p>
          </Card>

          <Card className="p-5 border-rose-200 bg-rose-50/30">
            <span className="text-xs font-semibold text-rose-700 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
              Documented Allergies
            </span>
            <p className="text-sm font-bold text-slate-900">
              {form.allergies || 'No allergies documented'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Check prior to commencing any medication</p>
          </Card>

          <Card className="p-5 border-teal-200 bg-teal-50/30">
            <span className="text-xs font-semibold text-teal-800 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              Privacy Status
            </span>
            <p className="text-sm font-bold text-slate-900">100% Private Health Vault</p>
            <p className="text-[11px] text-slate-500 mt-1">
              Encrypted storage, zero public record exposure
            </p>
          </Card>
        </div>

        {/* Narrative Baseline History */}
        <Card className="p-6 space-y-4 border-slate-200">
          <h2 className="text-base font-bold text-slate-900">Personal Health History & Notes</h2>
          {editing ? (
            <textarea
              rows={3}
              value={form.overview}
              onChange={(e) => setForm({ ...form, overview: e.target.value })}
              placeholder="Summarize your ongoing diagnoses, surgical history, or primary wellness focus..."
              className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {form.overview ||
                'No personal overview written yet. Click "Edit Medical Baseline" above to document your health journey background.'}
            </p>
          )}

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-700 uppercase mb-1">
              Emergency Clinical Notes & Alert Info
            </h3>
            {editing ? (
              <textarea
                rows={2}
                value={form.emergencyNotes}
                onChange={(e) => setForm({ ...form, emergencyNotes: e.target.value })}
                placeholder="e.g., Carries rescue inhaler, allergic to penicillin, wear medical alert bracelet..."
                className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                {form.emergencyNotes ||
                  'No emergency instructions logged. Useful for clinicians or emergency responders.'}
              </p>
            )}
          </div>
        </Card>

        {/* Dedicated 12-Module Health Workspace Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Health Journey Modules</h2>
            <span className="text-xs text-slate-500 font-medium">12 Dedicated Workspace Tools</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {JOURNEY_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link key={mod.title} href={mod.href} className="group">
                  <Card hover className="p-5 h-full flex flex-col justify-between border-slate-200 group-hover:border-teal-300 transition">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className={`p-2.5 rounded-xl ${mod.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">
                          {mod.tag}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm group-hover:text-teal-700 transition">
                        {mod.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-teal-600">
                      <span>Open Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
