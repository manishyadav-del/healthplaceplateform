'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Pill,
  Plus,
  Calendar,
  AlertTriangle,
  Edit,
  Trash2,
  CheckCircle,
  AlertCircle,
  Clock,
  Check,
  X,
  SkipForward,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function MedicineTrackerPage() {
  const [medicines, setMedicines] = useState([]);
  const [medLogsData, setMedLogsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all'); // all, active, inactive
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: '',
    purpose: '',
    dosage: '',
    frequency: '',
    prescribingDoctor: '',
    scheduledTimes: '08:00',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    sideEffects: '',
    notes: '',
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadMedicines = async () => {
    try {
      let url = '/api/journey/medicines';
      if (activeFilter === 'active') url += '?active=true';
      const [res, logRes] = await Promise.all([
        fetch(url),
        fetch(`/api/journey/medication-logs?date=${new Date().toISOString().split('T')[0]}`),
      ]);

      if (res.ok) {
        const d = await res.json();
        let list = d.medicines || [];
        if (activeFilter === 'inactive') {
          list = list.filter((m) => !m.isActive);
        }
        setMedicines(list);
      }

      if (logRes.ok) {
        const logData = await logRes.json();
        setMedLogsData(logData);
      }
    } catch (err) {
      console.error('Medicines load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedicines();
  }, [activeFilter]);

  const handleLogStatus = async (medicineId, scheduledTime, status) => {
    try {
      const res = await fetch('/api/journey/medication-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicineId,
          scheduledDate: new Date().toISOString().split('T')[0],
          scheduledTime,
          status,
        }),
      });
      if (res.ok) {
        loadMedicines();
      }
    } catch (err) {
      console.error('Update dose status error:', err);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      name: '',
      purpose: '',
      dosage: '',
      frequency: '',
      prescribingDoctor: '',
      scheduledTimes: '08:00',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      sideEffects: '',
      notes: '',
      isActive: true,
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      purpose: item.purpose,
      dosage: item.dosage,
      frequency: item.frequency || '',
      prescribingDoctor: item.prescribingDoctor || '',
      scheduledTimes: item.scheduledTimes || '08:00',
      startDate: item.startDate ? new Date(item.startDate).toISOString().split('T')[0] : '',
      endDate: item.endDate ? new Date(item.endDate).toISOString().split('T')[0] : '',
      sideEffects: item.sideEffects || '',
      notes: item.notes || '',
      isActive: item.isActive,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.dosage.trim()) {
      setError('Medicine name and recorded dosage are required');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const url = editingId ? `/api/journey/medicines/${editingId}` : '/api/journey/medicines';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save medication');

      setModalOpen(false);
      loadMedicines();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this medicine record?')) return;
    try {
      const res = await fetch(`/api/journey/medicines/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadMedicines();
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const activeMeds = medicines.filter((m) => m.isActive);
  const adherenceRate = medLogsData?.adherenceRate !== undefined ? medLogsData.adherenceRate : 100;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header & Disclaimer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Medicine Tracker & Adherence</h1>
            <p className="text-sm text-slate-500 mt-1">
              Keep an accurate record of prescribed medications, daily schedules, dose compliance, and observed side effects.
            </p>
          </div>
          <Button variant="primary" onClick={openCreateModal} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Medication
          </Button>
        </div>

        {/* Clinical Disclaimer Notice */}
        <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Safety Notice:</strong> Always take dosages strictly as prescribed by your licensed clinician or pharmacist. This platform logs your self-reported medications and never generates dosage recommendations or changes.
          </span>
        </div>

        {/* Today's Medication Schedule & Adherence Card */}
        {activeMeds.length > 0 && (
          <Card className="border-teal-200 bg-gradient-to-br from-teal-50/40 to-slate-50 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <span className="text-xs font-bold text-teal-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-teal-600" /> Today's Dose Schedule
                </span>
                <p className="text-xs text-slate-500 mt-0.5">Mark each eligible dose as taken, skipped, or missed.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Adherence Rate</span>
                  <span className="text-xl font-extrabold text-teal-700">{adherenceRate}%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeMeds.map((med) => {
                const todayLog = medLogsData?.logs?.find((l) => l.medicineId === med.id);
                const status = todayLog?.status || 'PENDING';

                return (
                  <div
                    key={med.id}
                    className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{med.name}</span>
                        <span className="text-xs text-slate-500 font-medium">{med.dosage}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {med.scheduledTimes || 'Daily dose'} • {med.purpose}
                        {med.prescribingDoctor ? ` • Dr. ${med.prescribingDoctor}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {status === 'TAKEN' ? (
                        <span className="px-2.5 py-1 text-xs font-bold text-emerald-700 bg-emerald-50 rounded-lg flex items-center gap-1 border border-emerald-200">
                          <Check className="w-3.5 h-3.5" /> Taken
                        </span>
                      ) : status === 'MISSED' ? (
                        <span className="px-2.5 py-1 text-xs font-bold text-rose-700 bg-rose-50 rounded-lg flex items-center gap-1 border border-rose-200">
                          <X className="w-3.5 h-3.5" /> Missed
                        </span>
                      ) : status === 'SKIPPED' ? (
                        <span className="px-2.5 py-1 text-xs font-bold text-amber-700 bg-amber-50 rounded-lg flex items-center gap-1 border border-amber-200">
                          <SkipForward className="w-3.5 h-3.5" /> Skipped
                        </span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleLogStatus(med.id, med.scheduledTimes || '08:00', 'TAKEN')}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition"
                            title="Mark Taken"
                          >
                            Take
                          </button>
                          <button
                            onClick={() => handleLogStatus(med.id, med.scheduledTimes || '08:00', 'SKIPPED')}
                            className="p-1 rounded-lg text-xs text-slate-400 hover:text-amber-600 hover:bg-slate-100 transition"
                            title="Skip"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleLogStatus(med.id, med.scheduledTimes || '08:00', 'MISSED')}
                            className="p-1 rounded-lg text-xs text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition"
                            title="Missed"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Filter Pills */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
              activeFilter === 'all'
                ? 'bg-slate-900 text-white font-semibold'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Medications
          </button>
          <button
            onClick={() => setActiveFilter('active')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
              activeFilter === 'active'
                ? 'bg-slate-900 text-white font-semibold'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Currently Active
          </button>
          <button
            onClick={() => setActiveFilter('inactive')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
              activeFilter === 'inactive'
                ? 'bg-slate-900 text-white font-semibold'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Past Regimens
          </button>
        </div>

        {/* Medicines List */}
        {loading ? (
          <LoadingSpinner text="Loading medications..." />
        ) : medicines.length === 0 ? (
          <EmptyState
            icon={Pill}
            title="No medications on file"
            description="Add your current vitamins, supplements, or prescribed medicines to track side effects and schedules."
            actionLabel="Add Medication"
            onAction={openCreateModal}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {medicines.map((item) => (
              <Card key={item.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                        item.isActive
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {item.isActive ? 'Active Regimen' : 'Completed / Inactive'}
                    </span>
                    <span className="text-xs text-slate-400">
                      Started: {formatDate(item.startDate)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-1">{item.name}</h3>
                  <p className="text-xs font-medium text-slate-600 mb-3">
                    Purpose: <span className="text-slate-800">{item.purpose}</span>
                  </p>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs text-slate-700 mb-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Recorded Dosage:</span>
                      <strong className="text-slate-900">{item.dosage}</strong>
                    </div>
                    {item.frequency && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Frequency:</span>
                        <span>{item.frequency}</span>
                      </div>
                    )}
                    {item.prescribingDoctor && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Prescribing Clinician:</span>
                        <span>Dr. {item.prescribingDoctor}</span>
                      </div>
                    )}
                    {item.endDate && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">End Date:</span>
                        <span>{formatDate(item.endDate)}</span>
                      </div>
                    )}
                  </div>

                  {item.sideEffects && (
                    <div className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-200 text-xs text-rose-800 mb-2">
                      <strong>Reported Side Effects:</strong> {item.sideEffects}
                    </div>
                  )}

                  {item.notes && (
                    <p className="text-xs text-slate-500 italic">Notes: {item.notes}</p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => openEditModal(item)}
                    className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded"
                    title="Edit record"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                    title="Delete record"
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
          title={editingId ? 'Edit Medication' : 'Add Medication'}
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
                Medicine Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Omeprazole, Lisinopril, Vitamin D3"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Clinical Purpose / Condition Treated
              </label>
              <input
                type="text"
                required
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                placeholder="e.g., Acid reflux reduction, blood pressure management"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Dosage as Prescribed
                </label>
                <input
                  type="text"
                  required
                  value={form.dosage}
                  onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                  placeholder="e.g., 20 mg, 1 tablet"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Frequency
                </label>
                <input
                  type="text"
                  value={form.frequency}
                  onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                  placeholder="e.g., Once daily in morning"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Prescribing Clinician
                </label>
                <input
                  type="text"
                  value={form.prescribingDoctor}
                  onChange={(e) => setForm({ ...form, prescribingDoctor: e.target.value })}
                  placeholder="e.g., Dr. Sarah Mitchell"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Scheduled Time
                </label>
                <input
                  type="time"
                  value={form.scheduledTimes}
                  onChange={(e) => setForm({ ...form, scheduledTimes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  End Date (Optional)
                </label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Observed Side Effects
              </label>
              <textarea
                rows={2}
                value={form.sideEffects}
                onChange={(e) => setForm({ ...form, sideEffects: e.target.value })}
                placeholder="e.g., Mild headache on first 2 days, mild dry mouth..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Personal Notes & Instructions
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g., Take 30 mins before breakfast with a full glass of water..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <label htmlFor="isActive" className="text-sm text-slate-700">
                Currently active medication
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                {editingId ? 'Update Medication' : 'Save Medication'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
