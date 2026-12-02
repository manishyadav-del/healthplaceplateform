'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Shield, Lock, Download, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export default function SettingsPage() {
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState('');

  const handleExportData = async () => {
    setDownloading(true);
    try {
      const [symRes, medRes, appRes, jourRes, goalRes] = await Promise.all([
        fetch('/api/journey/symptoms'),
        fetch('/api/journey/medicines'),
        fetch('/api/journey/appointments'),
        fetch('/api/journey/journal'),
        fetch('/api/journey/goals'),
      ]);

      const data = {
        exportedAt: new Date().toISOString(),
        platform: 'Personal Health Journey & Community Platform',
        symptoms: symRes.ok ? (await symRes.json()).symptoms : [],
        medicines: medRes.ok ? (await medRes.json()).medicines : [],
        appointments: appRes.ok ? (await appRes.json()).appointments : [],
        journal: jourRes.ok ? (await jourRes.json()).entries : [],
        goals: goalRes.ok ? (await goalRes.json()).goals : [],
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `my-health-records-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      setMessage('Your private health records were exported successfully.');
    } catch (err) {
      console.error('Export error:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Account & Privacy Settings</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your credentials, verify record isolation, and export your personal data vault.
          </p>
        </div>

        {message && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {/* Privacy Shield Info */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Privacy Isolation Standard</h3>
              <p className="text-xs text-slate-500">Zero public exposure for private records</p>
            </div>
          </div>
          <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
            By default, every symptom, medicine regimen, clinical appointment, document, and journal reflection is tagged as <strong className="text-slate-800">PRIVATE</strong>. Public APIs never query or serialize your records without your verified session ID.
          </p>
        </Card>

        {/* Data Portability / Export */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Health Record Portability (Export)</h3>
              <p className="text-xs text-slate-500">Download a complete copy of your personal vault</p>
            </div>
          </div>
          <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
            You own your health data. Generate a standardized JSON export of all your symptoms, medicines, appointments, and wellness journal reflections to share with your personal clinician.
          </p>
          <div>
            <Button
              variant="outline"
              size="sm"
              loading={downloading}
              onClick={handleExportData}
              className="gap-2"
            >
              <Download className="w-4 h-4 text-teal-600" />
              Download Full Health Export (.json)
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
