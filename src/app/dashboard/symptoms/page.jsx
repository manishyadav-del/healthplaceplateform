'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { HealthTrackingTabs } from '@/components/tracking/HealthTrackingTabs';
import {
  Activity,
  Plus,
  Calendar,
  Clock,
  Trash2,
  Edit,
  AlertCircle,
  Filter,
  CheckCircle,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { SeverityBadge } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function SymptomsTrackerPage() {
  const [symptoms, setSymptoms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form state
  const [form, setForm] = useState({
    name: '',
    severity: 'MILD',
    severityScore: 5,
    bodyLocation: '',
    status: 'ACTIVE',
    frequency: 'Intermittent',
    triggers: '',
    onsetDate: new Date().toISOString().split('T')[0],
    endDate: '',
    duration: '',
    description: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadSymptoms = async () => {
    try {
      let url = '/api/journey/symptoms';
      const params = new URLSearchParams();
      if (filterSeverity) params.append('severity', filterSeverity);
      if (filterStatus) params.append('status', filterStatus);
      const q = params.toString();
      if (q) url += `?${q}`;

      const res = await fetch(url);
      if (res.ok) {
        const d = await res.json();
        setSymptoms(d.symptoms || []);
      }
    } catch (err) {
      console.error('Symptoms load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSymptoms();
  }, [filterSeverity, filterStatus]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      name: '',
      severity: 'MILD',
      severityScore: 5,
      bodyLocation: '',
      status: 'ACTIVE',
      frequency: 'Intermittent',
      triggers: '',
      onsetDate: new Date().toISOString().split('T')[0],
      endDate: '',
      duration: '',
      description: '',
      notes: '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      severity: item.severity,
      severityScore: item.severityScore || 5,
      bodyLocation: item.bodyLocation || '',
      status: item.status || 'ACTIVE',
      frequency: item.frequency || 'Intermittent',
      triggers: item.triggers || '',
      onsetDate: item.onsetDate ? new Date(item.onsetDate).toISOString().split('T')[0] : '',
      endDate: item.endDate ? new Date(item.endDate).toISOString().split('T')[0] : '',
      duration: item.duration || '',
      description: item.description || '',
      notes: item.notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Symptom name is required');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const url = editingId ? `/api/journey/symptoms/${editingId}` : '/api/journey/symptoms';
      const method = editingId ? 'PUT' : 'POST';

      const payload = {
        ...form,
        severityScore: Number(form.severityScore),
        endDate: form.endDate || null,
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save symptom log');

      setModalOpen(false);
      loadSymptoms();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this symptom record?')) return;
    try {
      const res = await fetch(`/api/journey/symptoms/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadSymptoms();
      }
    } catch (err) {
      console.error('Delete symptom error:', err);
    }
  };

  return (
    <DashboardLayout>
      <HealthTrackingTabs />
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Symptom Tracker</h1>
            <p className="text-sm text-slate-500 mt-1">
              Log bodily observations, monitor severity trends on a 1-10 clinical scale, and identify potential triggers.
            </p>
          </div>
          <Button variant="primary" onClick={openCreateModal} className="gap-2">
            <Plus className="w-4 h-4" />
            Log Symptom
          </Button>
        </div>

        {/* Disclaimer */}
        <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-900 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Observational Log:</strong> Symptom records are self-reported observations to assist your personal tracking and doctor discussions. They do not constitute a medical diagnosis.
          </span>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 text-xs text-slate-500 font-medium mr-2">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </div>
          {/* Status filters */}
          {['', 'ACTIVE', 'IMPROVING', 'RESOLVED'].map((st) => (
            <button
              key={st || 'all-st'}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                filterStatus === st
                  ? 'bg-teal-600 text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st ? st.charAt(0) + st.slice(1).toLowerCase() : 'All Statuses'}
            </button>
          ))}
          <span className="text-slate-300">|</span>
          {/* Severity filters */}
          {['', 'MILD', 'MODERATE', 'SEVERE', 'CRITICAL'].map((sev) => (
            <button
              key={sev || 'all-sev'}
              onClick={() => setFilterSeverity(sev)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                filterSeverity === sev
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {sev ? sev.charAt(0) + sev.slice(1).toLowerCase() : 'All Severities'}
            </button>
          ))}
        </div>

        {/* Symptoms List */}
        {loading ? (
          <LoadingSpinner text="Loading symptom history..." />
        ) : symptoms.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No symptoms recorded"
            description="You have no symptoms matching this filter. Log an observation to begin tracking."
            actionLabel="Log a Symptom"
            onAction={openCreateModal}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {symptoms.map((item) => (
              <Card key={item.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={item.severity} />
                      <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        Intensity: {item.severityScore || 5}/10
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      Onset: {formatDate(item.onsetDate)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-lg font-bold text-slate-900">{item.name}</h3>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        item.status === 'RESOLVED'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : item.status === 'IMPROVING'
                          ? 'bg-teal-50 text-teal-700 border border-teal-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {item.status || 'ACTIVE'}
                    </span>
                  </div>

                  {item.bodyLocation && (
                    <p className="text-xs text-slate-600 font-medium mb-2">
                      Body Location: <span className="text-slate-800">{item.bodyLocation}</span>
                      {item.frequency ? ` • Frequency: ${item.frequency}` : ''}
                    </p>
                  )}

                  {item.description && (
                    <p className="text-sm text-slate-600 mb-3">{item.description}</p>
                  )}

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1 text-xs text-slate-600 mb-3">
                    {item.duration && (
                      <div>
                        <span className="font-medium text-slate-500">Duration:</span> {item.duration}
                      </div>
                    )}
                    {item.triggers && (
                      <div>
                        <span className="font-medium text-slate-500">Suspected Triggers:</span> {item.triggers}
                      </div>
                    )}
                    {item.endDate && (
                      <div>
                        <span className="font-medium text-slate-500">Resolved On:</span> {formatDate(item.endDate)}
                      </div>
                    )}
                  </div>

                  {item.notes && (
                    <p className="text-xs text-slate-500 italic">Notes: {item.notes}</p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => openEditModal(item)}
                    className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded"
                    title="Edit entry"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                    title="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Modal */}
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingId ? 'Edit Symptom Observation' : 'Log Symptom Observation'}
        >
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Symptom Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Epigastric Burning, Migraine, Joint Stiffness"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Severity Tier
                </label>
                <select
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="MILD">Mild (Manageable)</option>
                  <option value="MODERATE">Moderate (Disrupts tasks)</option>
                  <option value="SEVERE">Severe (Significant pain)</option>
                  <option value="CRITICAL">Critical (Urgent attention)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Intensity Score (1-10): <span className="text-teal-600 font-bold">{form.severityScore}</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={form.severityScore}
                  onChange={(e) => setForm({ ...form, severityScore: e.target.value })}
                  className="w-full accent-teal-600 cursor-pointer mt-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Body Location
                </label>
                <input
                  type="text"
                  value={form.bodyLocation}
                  onChange={(e) => setForm({ ...form, bodyLocation: e.target.value })}
                  placeholder="e.g., Upper abdomen, Temple, Left knee"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="IMPROVING">Improving</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Onset Date
                </label>
                <input
                  type="date"
                  required
                  value={form.onsetDate}
                  onChange={(e) => setForm({ ...form, onsetDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Duration / Frequency
                </label>
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="e.g., 45 minutes, constant since morning"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Suspected Triggers
              </label>
              <input
                type="text"
                value={form.triggers}
                onChange={(e) => setForm({ ...form, triggers: e.target.value })}
                placeholder="e.g., Spicy food late at night, poor posture, lack of sleep"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Personal Observations & Relief Notes
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g., Eased after drinking a glass of warm water and sitting upright..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                {editingId ? 'Update Symptom' : 'Save Symptom'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
