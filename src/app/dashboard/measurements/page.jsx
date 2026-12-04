'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  HeartPulse,
  Scale,
  Activity,
  Droplet,
  Thermometer,
  Gauge,
  Plus,
  Trash2,
  Edit3,
  Download,
  Filter,
  AlertCircle,
  Clock,
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { HealthTrackingTabs } from '@/components/tracking/HealthTrackingTabs';

const MeasurementCharts = dynamic(
  () => import('@/components/measurements/MeasurementCharts').then((m) => m.MeasurementCharts),
  {
    ssr: false,
    loading: () => <div className="h-[260px] animate-pulse rounded-2xl bg-slate-100" />,
  }
);
import { formatDate, formatDateTime } from '@/lib/utils';

const MEASUREMENT_TYPES = [
  { type: 'WEIGHT', label: 'Weight', units: ['kg', 'lbs'], defaultUnit: 'kg', icon: Scale, color: 'text-teal-600 bg-teal-50' },
  { type: 'BLOOD_PRESSURE', label: 'Blood Pressure', units: ['mmHg'], defaultUnit: 'mmHg', icon: Activity, color: 'text-rose-600 bg-rose-50' },
  { type: 'HEART_RATE', label: 'Heart Rate', units: ['BPM'], defaultUnit: 'BPM', icon: HeartPulse, color: 'text-red-600 bg-red-50' },
  { type: 'BLOOD_GLUCOSE', label: 'Blood Glucose', units: ['mg/dL', 'mmol/L'], defaultUnit: 'mg/dL', icon: Droplet, color: 'text-amber-600 bg-amber-50' },
  { type: 'SPO2', label: 'Blood Oxygen (SpO₂)', units: ['%'], defaultUnit: '%', icon: Gauge, color: 'text-blue-600 bg-blue-50' },
  { type: 'BODY_TEMPERATURE', label: 'Body Temperature', units: ['°C', '°F'], defaultUnit: '°C', icon: Thermometer, color: 'text-purple-600 bg-purple-50' },
  { type: 'HEIGHT', label: 'Height', units: ['cm', 'in', 'm'], defaultUnit: 'cm', icon: Scale, color: 'text-indigo-600 bg-indigo-50' },
  { type: 'WAIST_CIRCUMFERENCE', label: 'Waist Circumference', units: ['cm', 'in'], defaultUnit: 'cm', icon: Scale, color: 'text-emerald-600 bg-emerald-50' },
];

const OVERVIEW_CARD_TYPES = [
  { type: 'WEIGHT', label: 'Weight', icon: Scale, iconBg: 'bg-teal-50 text-teal-600', hoverBorder: 'hover:border-teal-200' },
  { type: 'BLOOD_PRESSURE', label: 'Blood Pressure', icon: Activity, iconBg: 'bg-rose-50 text-rose-600', hoverBorder: 'hover:border-rose-200' },
  { type: 'HEART_RATE', label: 'Heart Rate', icon: HeartPulse, iconBg: 'bg-red-50 text-red-600', hoverBorder: 'hover:border-red-200' },
  { type: 'BLOOD_GLUCOSE', label: 'Blood Glucose', icon: Droplet, iconBg: 'bg-amber-50 text-amber-600', hoverBorder: 'hover:border-amber-200' },
  { type: 'SPO2', label: 'Oxygen Saturation (SpO₂)', icon: Gauge, iconBg: 'bg-blue-50 text-blue-600', hoverBorder: 'hover:border-blue-200' },
  { type: 'BODY_TEMPERATURE', label: 'Body Temperature', icon: Thermometer, iconBg: 'bg-purple-50 text-purple-600', hoverBorder: 'hover:border-purple-200' },
];

const EMPTY_FORM = {
  type: 'WEIGHT',
  value: '',
  unit: 'kg',
  systolic: '',
  diastolic: '',
  context: 'resting',
  recordedAt: new Date().toISOString().slice(0, 16),
  notes: '',
};

export default function MeasurementsPage() {
  const [measurements, setMeasurements] = useState([]);
  const [chartRecords, setChartRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Filters & Pagination
  const [selectedType, setSelectedType] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  // Add/Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [formData, setFormData] = useState(EMPTY_FORM);

  const fetchMeasurements = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        sortOrder,
        summary: 'true',
      });
      if (selectedType !== 'ALL') params.set('type', selectedType);
      if (dateFrom) params.set('from', dateFrom);
      if (dateTo) params.set('to', dateTo);
      if (searchTerm.trim()) params.set('search', searchTerm.trim());

      const [tableRes, chartRes] = await Promise.all([
        fetch(`/api/journey/measurements?${params.toString()}`),
        fetch('/api/journey/measurements?limit=100&sortOrder=asc'),
      ]);

      const tableData = await tableRes.json();
      if (!tableRes.ok) {
        throw new Error(tableData.error || 'Failed to load measurements');
      }

      setMeasurements(tableData.measurements || []);
      setPagination(tableData.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 });
      if (tableData.summary) setSummary(tableData.summary);

      if (chartRes.ok) {
        const chartData = await chartRes.json();
        setChartRecords(chartData.measurements || []);
      }
    } catch (err) {
      setFetchError(err.message || 'Unable to load health measurements');
    } finally {
      setLoading(false);
    }
  }, [page, sortOrder, selectedType, dateFrom, dateTo, searchTerm]);

  useEffect(() => {
    fetchMeasurements();
  }, [fetchMeasurements]);

  const openAddModal = () => {
    setEditingId(null);
    setFormError('');
    setFormData({
      ...EMPTY_FORM,
      recordedAt: new Date().toISOString().slice(0, 16),
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setFormError('');
    setFormData({
      type: item.type,
      value: item.type === 'BLOOD_PRESSURE' ? '' : String(item.value),
      unit: item.unit,
      systolic: item.type === 'BLOOD_PRESSURE' ? String(item.systolic ?? item.value) : '',
      diastolic: item.type === 'BLOOD_PRESSURE' ? String(item.secondaryValue ?? item.diastolic ?? '') : '',
      context: item.context || 'resting',
      recordedAt: new Date(item.recordedAt).toISOString().slice(0, 16),
      notes: item.notes || '',
    });
    setShowModal(true);
  };

  const handleTypeChange = (newType) => {
    const meta = MEASUREMENT_TYPES.find((m) => m.type === newType);
    setFormData((prev) => ({
      ...prev,
      type: newType,
      unit: meta ? meta.defaultUnit : 'units',
      value: '',
      systolic: '',
      diastolic: '',
      context: newType === 'BLOOD_GLUCOSE' ? 'fasting' : 'resting',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    setSuccessMsg('');

    try {
      const isBP = formData.type === 'BLOOD_PRESSURE';
      const parsedDate = new Date(formData.recordedAt);
      if (Number.isNaN(parsedDate.getTime())) {
        throw new Error('Please provide a valid recording date and time.');
      }

      if (isBP) {
        const sys = Number(formData.systolic);
        const dia = Number(formData.diastolic);
        if (!formData.systolic || !formData.diastolic || Number.isNaN(sys) || Number.isNaN(dia)) {
          throw new Error('Please provide valid systolic and diastolic blood pressure values.');
        }
      } else if (formData.value === '' || Number.isNaN(Number(formData.value))) {
        throw new Error('Please enter a valid numeric measurement value.');
      }

      const payload = {
        type: formData.type,
        unit: formData.unit,
        recordedAt: parsedDate.toISOString(),
        notes: formData.notes ? formData.notes.trim() : null,
        value: isBP ? Number(formData.systolic) : Number(formData.value),
        secondaryValue: isBP ? Number(formData.diastolic) : null,
        systolic: isBP ? Number(formData.systolic) : null,
        diastolic: isBP ? Number(formData.diastolic) : null,
        context: ['BLOOD_GLUCOSE', 'HEART_RATE', 'BLOOD_PRESSURE'].includes(formData.type) ? formData.context : null,
      };

      const endpoint = editingId
        ? `/api/journey/measurements/${editingId}`
        : '/api/journey/measurements';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save measurement');
      }

      setSuccessMsg(editingId ? 'Health measurement updated successfully.' : 'Health measurement logged successfully.');
      setShowModal(false);
      setEditingId(null);
      fetchMeasurements();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this measurement record?')) return;
    try {
      const res = await fetch(`/api/journey/measurements/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete measurement');
      }
      setSuccessMsg('Measurement deleted.');
      fetchMeasurements();
    } catch (err) {
      setFetchError(err.message);
    }
  };

  const exportCSV = () => {
    if (measurements.length === 0) return;
    let csv = 'Type,Value,SecondaryValue,Unit,Context,RecordedAt,Notes\n';
    measurements.forEach((m) => {
      const sec = m.secondaryValue ?? m.diastolic ?? '';
      csv += `"${m.type}","${m.value}","${sec}","${m.unit}","${m.context || ''}","${m.recordedAt}","${(m.notes || '').replace(/"/g, '""')}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `health-measurements-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeTypeMeta = MEASUREMENT_TYPES.find((m) => m.type === formData.type) || MEASUREMENT_TYPES[0];

  return (
    <DashboardLayout>
      <HealthTrackingTabs />
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Health Measurements</h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-100 text-teal-800">
                Private Vitals
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Track, visualize, and review your vital measurements with clinical accuracy.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={exportCSV} disabled={measurements.length === 0}>
              <Download className="w-4 h-4 mr-1.5" />
              Export CSV
            </Button>
            <Button onClick={openAddModal} size="sm">
              <Plus className="w-4 h-4 mr-1.5" />
              Log Measurement
            </Button>
          </div>
        </div>

        {/* Clinical Disclaimer */}
        <div className="p-3.5 bg-blue-50 border border-blue-200/80 rounded-xl flex items-start gap-3 text-xs text-blue-900">
          <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <div>
            <span className="font-semibold">Patient Note:</span> Health measurements are self-recorded observations for personal tracking. They do not substitute for certified clinical evaluations or generate automatic medical diagnoses.
          </div>
        </div>

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-emerald-600 hover:underline font-semibold">
              Dismiss
            </button>
          </div>
        )}

        {fetchError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between">
            <span>{fetchError}</span>
            <button onClick={fetchMeasurements} className="text-rose-700 underline font-semibold">
              Retry
            </button>
          </div>
        )}

        {/* A. Overview Section: 6 Vital Snapshot Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {OVERVIEW_CARD_TYPES.map((card) => {
            const Icon = card.icon;
            const typeSummary = summary?.byType?.[card.type];
            const latest = typeSummary?.latest;
            const previous = typeSummary?.previous;

            return (
              <Card key={card.type} className={`p-4 border-slate-200 transition ${card.hoverBorder}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {card.label}
                  </span>
                  <div className={`p-2 rounded-lg ${card.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2">
                  {latest ? (
                    <>
                      <div className="text-2xl font-bold text-slate-900">
                        {card.type === 'BLOOD_PRESSURE'
                          ? `${latest.systolic ?? latest.value}/${latest.secondaryValue ?? latest.diastolic ?? '—'}`
                          : latest.value}{' '}
                        <span className="text-sm font-medium text-slate-500">{latest.unit}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {formatDate(latest.recordedAt)}
                        {latest.context ? ` (${latest.context.replace('_', ' ')})` : ''}
                      </p>
                      {previous && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          Previous:{' '}
                          <span className="font-semibold">
                            {card.type === 'BLOOD_PRESSURE'
                              ? `${previous.systolic ?? previous.value}/${previous.secondaryValue ?? previous.diastolic ?? '—'}`
                              : previous.value}{' '}
                            {previous.unit}
                          </span>{' '}
                          ({formatDate(previous.recordedAt)})
                        </p>
                      )}
                    </>
                  ) : (
                    <span className="text-sm text-slate-400 italic">No {card.label.toLowerCase()} recorded</span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* D. Measurement Charts */}
        <MeasurementCharts records={chartRecords} />

        {/* C. Filter & Search Toolbar */}
        <div className="space-y-3 p-3 bg-white border border-slate-200 rounded-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 px-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Type:
            </span>
            <button
              onClick={() => {
                setSelectedType('ALL');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                selectedType === 'ALL'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Types
            </button>
            {MEASUREMENT_TYPES.map((t) => (
              <button
                key={t.type}
                onClick={() => {
                  setSelectedType(t.type);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  selectedType === t.type
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search notes, context, or unit..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">From:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">To:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs text-slate-700"
              />
            </div>

            <button
              onClick={() => {
                setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                setPage(1);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-medium"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
            </button>

            {(dateFrom || dateTo || searchTerm || selectedType !== 'ALL') && (
              <button
                onClick={() => {
                  setSelectedType('ALL');
                  setDateFrom('');
                  setDateTo('');
                  setSearchTerm('');
                  setPage(1);
                }}
                className="text-teal-600 hover:underline font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Measurements Table / History */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between py-4 border-b border-slate-100">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">Recorded Measurements Log</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {measurements.length} of {pagination.total} {selectedType === 'ALL' ? 'total records' : `${selectedType} records`}
              </p>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-12 flex justify-center">
                <LoadingSpinner />
              </div>
            ) : measurements.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  icon={HeartPulse}
                  title="No measurements found"
                  description="Start recording your weight, blood pressure, glucose, SpO2, temperature, or pulse to monitor vital patterns over time."
                  actionLabel="Log Measurement"
                  onAction={openAddModal}
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 text-xs font-semibold">
                      <tr>
                        <th className="px-6 py-3.5">Measurement</th>
                        <th className="px-6 py-3.5">Recorded Value</th>
                        <th className="px-6 py-3.5">Context</th>
                        <th className="px-6 py-3.5">Timestamp</th>
                        <th className="px-6 py-3.5">Notes</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {measurements.map((item) => {
                        const meta = MEASUREMENT_TYPES.find((m) => m.type === item.type) || {
                          label: item.type,
                          color: 'text-slate-600 bg-slate-50',
                        };
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/60 transition">
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded-md text-xs font-semibold ${meta.color}`}>
                                {meta.label}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-bold text-slate-900">
                              {item.type === 'BLOOD_PRESSURE' ? (
                                <span>
                                  {item.systolic ?? item.value}/{item.secondaryValue ?? item.diastolic ?? '—'}{' '}
                                  <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                                </span>
                              ) : (
                                <span>
                                  {item.value} <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              {item.context ? (
                                <span className="capitalize px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-700">
                                  {item.context.replace('_', ' ')}
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-500">
                              {formatDateTime(item.recordedAt)}
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-600 max-w-xs truncate">
                              {item.notes || '—'}
                            </td>
                            <td className="px-6 py-4 text-right space-x-1">
                              <button
                                onClick={() => openEditModal(item)}
                                className="p-1.5 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-teal-50 transition"
                                title="Edit Record"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(item.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                                title="Delete Record"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                {pagination.totalPages > 1 && (
                  <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span>
                      Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pagination.page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="w-4 h-4 mr-1" /> Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Add / Edit Measurement Modal */}
        <Modal
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setEditingId(null);
          }}
          title={editingId ? 'Edit Health Measurement' : 'Record Health Measurement'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vital Measurement Type</label>
              <select
                value={formData.type}
                onChange={(e) => handleTypeChange(e.target.value)}
                disabled={Boolean(editingId)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500 disabled:bg-slate-100"
              >
                {MEASUREMENT_TYPES.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.label} ({t.defaultUnit})
                  </option>
                ))}
              </select>
            </div>

            {formData.type === 'BLOOD_PRESSURE' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Systolic (mmHg)</label>
                  <input
                    type="number"
                    step="1"
                    required
                    placeholder="e.g. 120"
                    value={formData.systolic}
                    onChange={(e) => setFormData({ ...formData, systolic: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Diastolic (mmHg)</label>
                  <input
                    type="number"
                    step="1"
                    required
                    placeholder="e.g. 80"
                    value={formData.diastolic}
                    onChange={(e) => setFormData({ ...formData, diastolic: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Value</label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="e.g. 72.5"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500"
                  >
                    {activeTypeMeta.units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {['BLOOD_GLUCOSE', 'BLOOD_PRESSURE', 'HEART_RATE'].includes(formData.type) && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Measurement Context</label>
                <select
                  value={formData.context}
                  onChange={(e) => setFormData({ ...formData, context: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-teal-500"
                >
                  {formData.type === 'BLOOD_GLUCOSE' ? (
                    <>
                      <option value="fasting">Fasting (Morning Before Food)</option>
                      <option value="before_meal">Before Meal</option>
                      <option value="after_meal">After Meal (2 hrs postprandial)</option>
                      <option value="random">Random Observation</option>
                    </>
                  ) : (
                    <>
                      <option value="resting">Resting / Calm</option>
                      <option value="post_workout">Post Workout / Exercise</option>
                      <option value="stressed">High Stress</option>
                      <option value="morning">Morning Upon Waking</option>
                    </>
                  )}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date & Time</label>
              <input
                type="datetime-local"
                required
                value={formData.recordedAt}
                onChange={(e) => setFormData({ ...formData, recordedAt: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Personal Notes</label>
              <textarea
                rows={2}
                maxLength={1000}
                placeholder="e.g. Seated 5 minutes, arm supported at heart level..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editingId ? 'Update Measurement' : 'Save Measurement'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
