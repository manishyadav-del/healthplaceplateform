'use client';

import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Download,
  Calendar,
  CheckSquare,
  Square,
  AlertCircle,
  FileText,
  Clock,
  User,
  HeartPulse,
  Activity,
  Pill,
  Apple,
  Droplets,
  Moon,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { formatDate, formatDateTime } from '@/lib/utils';

const SECTIONS = [
  { id: 'profile', label: 'Health Profile & Allergies', icon: User, defaultChecked: true },
  { id: 'measurements', label: 'Health Measurements (BP, Weight, Glucose, Pulse)', icon: HeartPulse, defaultChecked: true },
  { id: 'symptoms', label: 'Symptom Log & Severity Observations', icon: Activity, defaultChecked: true },
  { id: 'medicines', label: 'Medications & Adherence Records', icon: Pill, defaultChecked: true },
  { id: 'nutrition', label: 'Nutrition Intake & Macro Summaries', icon: Apple, defaultChecked: true },
  { id: 'water', label: 'Daily Water Consumption', icon: Droplets, defaultChecked: true },
  { id: 'sleep', label: 'Sleep Cycles & Quality Records', icon: Moon, defaultChecked: true },
  { id: 'appointments', label: 'Clinical Visits & Appointment History', icon: Calendar, defaultChecked: true },
  { id: 'journal', label: 'Health Reflections & Mood Journal', icon: FileText, defaultChecked: false },
  { id: 'documents', label: 'Uploaded Medical Document Metadata', icon: FileSpreadsheet, defaultChecked: false },
];

export default function ReportsPage() {
  const [title, setTitle] = useState('Personal Health Journey Clinical Summary');
  const [dateRange, setDateRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [customTo, setCustomTo] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSections, setSelectedSections] = useState(
    SECTIONS.filter((s) => s.defaultChecked).map((s) => s.id)
  );

  const [generating, setGenerating] = useState(false);
  const [generatedReport, setGeneratedReport] = useState(null);
  const [pastReports, setPastReports] = useState([]);
  const [error, setError] = useState('');

  // Fetch past report logs
  const fetchPastReports = async () => {
    try {
      const res = await fetch('/api/journey/reports');
      const data = await res.json();
      if (res.ok) setPastReports(data.reports || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPastReports();
  }, []);

  const handleRangeChange = (val) => {
    setDateRange(val);
    const to = new Date();
    let from = new Date();
    if (val === '7d') from.setDate(to.getDate() - 7);
    else if (val === '30d') from.setDate(to.getDate() - 30);
    else if (val === '90d') from.setDate(to.getDate() - 90);
    setCustomFrom(from.toISOString().split('T')[0]);
    setCustomTo(to.toISOString().split('T')[0]);
  };

  const toggleSection = (id) => {
    setSelectedSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const generateReport = async (format = 'JSON') => {
    if (selectedSections.length === 0) {
      alert('Please select at least one health section to include in the report.');
      return;
    }

    setGenerating(true);
    setError('');

    try {
      const payload = {
        title,
        dateFrom: new Date(customFrom).toISOString(),
        dateTo: new Date(customTo).toISOString(),
        includedSections: selectedSections,
        format,
        notes: 'Generated via patient portal export',
      };

      if (format === 'CSV') {
        // Trigger CSV download
        const res = await fetch('/api/journey/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error('Failed to generate CSV export');

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `health-report-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        fetchPastReports();
        return;
      }

      // JSON preview for print/view
      const res = await fetch('/api/journey/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate report');

      setGeneratedReport(data.data);
      fetchPastReports();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
      {/* Header (hidden in print) */}
      <div className="print:hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Personal Health Reports</h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-100 text-teal-800">
              Clinical Export
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Generate printable health summaries, CSV archives, and consultation dossiers under your complete control.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateReport('CSV')}
            disabled={generating}
          >
            <Download className="w-4 h-4 mr-1.5" />
            Export CSV
          </Button>
          <Button
            size="sm"
            onClick={() => generateReport('JSON')}
            disabled={generating}
          >
            <Eye className="w-4 h-4 mr-1.5" />
            {generating ? 'Generating...' : 'Generate Preview'}
          </Button>
        </div>
      </div>

      {/* Configuration Controls (hidden in print) */}
      <div className="print:hidden grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Report Scope & Timeframe */}
        <Card className="p-5 border-slate-200">
          <CardTitle className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600" /> Report Scope & Date Range
          </CardTitle>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Report Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Timeframe Presets</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['7d', '30d', '90d'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleRangeChange(preset)}
                    className={`py-1 text-xs rounded-md font-medium border transition ${
                      dateRange === preset
                        ? 'bg-teal-50 border-teal-500 text-teal-800 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    Last {preset.replace('d', ' Days')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">From Date</label>
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => {
                    setDateRange('custom');
                    setCustomFrom(e.target.value);
                  }}
                  className="w-full px-2 py-1 border border-slate-300 rounded text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">To Date</label>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => {
                    setDateRange('custom');
                    setCustomTo(e.target.value);
                  }}
                  className="w-full px-2 py-1 border border-slate-300 rounded text-xs"
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Section Selectors */}
        <Card className="p-5 border-slate-200 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-teal-600" /> Included Health Records
            </CardTitle>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedSections(SECTIONS.map((s) => s.id))}
                className="text-xs text-teal-700 hover:underline font-medium"
              >
                Select All
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => setSelectedSections([])}
                className="text-xs text-slate-500 hover:underline"
              >
                Deselect All
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SECTIONS.map((sec) => {
              const checked = selectedSections.includes(sec.id);
              const Icon = sec.icon;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className={`p-2.5 rounded-lg border text-left flex items-center gap-3 transition ${
                    checked
                      ? 'border-teal-400 bg-teal-50/50 text-slate-900 font-semibold'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <div className={`p-1.5 rounded-md ${checked ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs flex-1">{sec.label}</span>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Generated Report Preview Area */}
      {generatedReport ? (
        <Card className="border-slate-300 shadow-md">
          {/* Action bar on top of preview (hidden in print) */}
          <div className="print:hidden p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                Report Ready
              </span>
              <span className="text-xs text-slate-500">
                Generated {new Date(generatedReport.generatedAt).toLocaleTimeString()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handlePrint}>
                <Printer className="w-4 h-4 mr-1.5" />
                Print / Save as PDF
              </Button>
              <Button size="sm" onClick={() => generateReport('CSV')}>
                <Download className="w-4 h-4 mr-1.5" />
                Download CSV
              </Button>
            </div>
          </div>

          {/* Printable Report Document Sheet */}
          <div className="p-8 space-y-6 bg-white text-slate-900 print:p-0">
            {/* Header with platform brand & patient details */}
            <div className="border-b-2 border-slate-900 pb-4 flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{generatedReport.title}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Report Timeframe: {formatDate(generatedReport.dateRange.from)} — {formatDate(generatedReport.dateRange.to)}
                </p>
              </div>
              <div className="text-right text-xs">
                <p className="font-bold text-slate-900">Patient: {generatedReport.patient.name}</p>
                <p className="text-slate-500">{generatedReport.patient.email}</p>
                <p className="text-slate-400 text-[11px] mt-0.5">Exported: {formatDateTime(generatedReport.generatedAt)}</p>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
              <p className="font-semibold text-slate-800 mb-0.5">Notice & Clinical Disclaimer:</p>
              <p>{generatedReport.disclaimer}</p>
            </div>

            {/* Profile & Journey */}
            {generatedReport.profile && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-teal-800 border-b border-teal-100 pb-1">
                  1. Patient Profile & Clinical Baseline
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div><span className="text-slate-400">Blood Group:</span> <strong>{generatedReport.profile.bloodGroup || 'Not recorded'}</strong></div>
                  <div><span className="text-slate-400">Gender:</span> <strong>{generatedReport.profile.gender || '—'}</strong></div>
                  <div><span className="text-slate-400">Location:</span> <strong>{generatedReport.profile.location || '—'}</strong></div>
                  <div><span className="text-slate-400">Emergency:</span> <strong>{generatedReport.profile.emergencyContact || '—'}</strong></div>
                </div>
                {generatedReport.journey?.allergies && (
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800">
                    <strong>Reported Allergies:</strong> {generatedReport.journey.allergies}
                  </div>
                )}
              </div>
            )}

            {/* Health Measurements */}
            {generatedReport.measurements && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-teal-800 border-b border-teal-100 pb-1">
                  2. Health Measurements ({generatedReport.measurements.length} records)
                </h3>
                {generatedReport.measurements.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No measurements recorded in timeframe.</p>
                ) : (
                  <table className="w-full text-xs text-left border border-slate-200">
                    <thead className="bg-slate-50 text-slate-700">
                      <tr>
                        <th className="p-2 border">Vital Type</th>
                        <th className="p-2 border">Value</th>
                        <th className="p-2 border">Context</th>
                        <th className="p-2 border">Date & Time</th>
                        <th className="p-2 border">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {generatedReport.measurements.map((m) => (
                        <tr key={m.id}>
                          <td className="p-2 border font-semibold">{m.type.replace('_', ' ')}</td>
                          <td className="p-2 border font-bold">
                            {m.type === 'BLOOD_PRESSURE' ? `${m.systolic || m.value}/${m.diastolic} ${m.unit}` : `${m.value} ${m.unit}`}
                          </td>
                          <td className="p-2 border">{m.context || '—'}</td>
                          <td className="p-2 border">{formatDateTime(m.recordedAt)}</td>
                          <td className="p-2 border text-slate-600">{m.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Symptoms */}
            {generatedReport.symptoms && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-teal-800 border-b border-teal-100 pb-1">
                  3. Symptom Log ({generatedReport.symptoms.length} entries)
                </h3>
                {generatedReport.symptoms.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No symptoms logged in timeframe.</p>
                ) : (
                  <table className="w-full text-xs text-left border border-slate-200">
                    <thead className="bg-slate-50 text-slate-700">
                      <tr>
                        <th className="p-2 border">Symptom</th>
                        <th className="p-2 border">Severity</th>
                        <th className="p-2 border">Status</th>
                        <th className="p-2 border">Location</th>
                        <th className="p-2 border">Onset Date</th>
                        <th className="p-2 border">Triggers / Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {generatedReport.symptoms.map((s) => (
                        <tr key={s.id}>
                          <td className="p-2 border font-semibold">{s.name}</td>
                          <td className="p-2 border">{s.severity} ({s.severityScore || 5}/10)</td>
                          <td className="p-2 border">{s.status || 'ACTIVE'}</td>
                          <td className="p-2 border">{s.bodyLocation || '—'}</td>
                          <td className="p-2 border">{formatDate(s.onsetDate)}</td>
                          <td className="p-2 border text-slate-600">
                            {s.triggers ? `Triggers: ${s.triggers}. ` : ''}
                            {s.notes || ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Medications & Doses */}
            {generatedReport.medicines && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-teal-800 border-b border-teal-100 pb-1">
                  4. Medication Regimens & Adherence
                </h3>
                <table className="w-full text-xs text-left border border-slate-200">
                  <thead className="bg-slate-50 text-slate-700">
                    <tr>
                      <th className="p-2 border">Medicine</th>
                      <th className="p-2 border">Purpose</th>
                      <th className="p-2 border">Dosage & Frequency</th>
                      <th className="p-2 border">Doctor</th>
                      <th className="p-2 border">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {generatedReport.medicines.map((m) => (
                      <tr key={m.id}>
                        <td className="p-2 border font-semibold">{m.name}</td>
                        <td className="p-2 border">{m.purpose}</td>
                        <td className="p-2 border">{m.dosage} {m.frequency ? `(${m.frequency})` : ''}</td>
                        <td className="p-2 border">{m.prescribingDoctor || '—'}</td>
                        <td className="p-2 border">{m.isActive ? 'Active' : 'Completed'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Sleep Summary */}
            {generatedReport.sleep && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-teal-800 border-b border-teal-100 pb-1">
                  5. Sleep History ({generatedReport.sleep.length} records)
                </h3>
                {generatedReport.sleep.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No sleep sessions logged.</p>
                ) : (
                  <table className="w-full text-xs text-left border border-slate-200">
                    <thead className="bg-slate-50 text-slate-700">
                      <tr>
                        <th className="p-2 border">Date</th>
                        <th className="p-2 border">Duration</th>
                        <th className="p-2 border">Quality</th>
                        <th className="p-2 border">Awakenings</th>
                        <th className="p-2 border">Observations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {generatedReport.sleep.map((sl) => (
                        <tr key={sl.id}>
                          <td className="p-2 border">{formatDate(sl.date)}</td>
                          <td className="p-2 border font-bold">{(sl.durationMinutes / 60).toFixed(1)} hrs</td>
                          <td className="p-2 border">{sl.quality}</td>
                          <td className="p-2 border">{sl.nightAwakenings}</td>
                          <td className="p-2 border text-slate-600">{sl.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="pt-6 border-t border-slate-200 text-center text-[11px] text-slate-400">
              Personal Health Journey & Community Platform • Secure Patient Portal Export • Confidential
            </div>
          </div>
        </Card>
      ) : (
        <Card className="p-12 text-center border-slate-200">
          <FileSpreadsheet className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">Configure and Generate Your Report</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
            Select your preferred timeframe and health modules above, then click "Generate Preview" to review your clinical summary.
          </p>
          <Button onClick={() => generateReport('JSON')} disabled={generating}>
            <Eye className="w-4 h-4 mr-1.5" />
            Generate Preview
          </Button>
        </Card>
      )}
    </div>
    </DashboardLayout>
  );
}
