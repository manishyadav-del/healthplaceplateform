'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Calendar,
  Clock,
  MapPin,
  Plus,
  Edit,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    doctorName: '',
    clinicOrHospital: '',
    appointmentDate: new Date().toISOString().split('T')[0],
    appointmentTime: '10:00 AM',
    reason: '',
    notes: '',
    followUpStatus: 'SCHEDULED',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadAppointments = async () => {
    try {
      let url = '/api/journey/appointments';
      if (statusFilter) url += `?status=${statusFilter}`;
      const res = await fetch(url);
      if (res.ok) {
        const d = await res.json();
        setAppointments(d.appointments || []);
      }
    } catch (err) {
      console.error('Appointments load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, [statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      doctorName: '',
      clinicOrHospital: '',
      appointmentDate: new Date().toISOString().split('T')[0],
      appointmentTime: '10:00 AM',
      reason: '',
      notes: '',
      followUpStatus: 'SCHEDULED',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      doctorName: item.doctorName,
      clinicOrHospital: item.clinicOrHospital,
      appointmentDate: item.appointmentDate ? new Date(item.appointmentDate).toISOString().split('T')[0] : '',
      appointmentTime: item.appointmentTime,
      reason: item.reason,
      notes: item.notes || '',
      followUpStatus: item.followUpStatus,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.doctorName.trim() || !form.clinicOrHospital.trim() || !form.reason.trim()) {
      setError('Doctor name, clinic, and visit reason are required');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const url = editingId ? `/api/journey/appointments/${editingId}` : '/api/journey/appointments';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save appointment');

      setModalOpen(false);
      loadAppointments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this appointment record?')) return;
    try {
      const res = await fetch(`/api/journey/appointments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadAppointments();
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Appointment Manager</h1>
            <p className="text-sm text-slate-500 mt-1">
              Organize upcoming hospital visits, routine clinical reviews, and clinician follow-ups.
            </p>
          </div>
          <Button variant="primary" onClick={openCreateModal} className="gap-2">
            <Plus className="w-4 h-4" />
            Schedule Visit
          </Button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['', 'SCHEDULED', 'COMPLETED', 'FOLLOW_UP_REQUIRED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st === '' ? 'All Appointments' : st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner text="Loading appointments..." />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No appointments scheduled"
            description="Keep your clinical reviews organized and prepare questions beforehand."
            actionLabel="Schedule Appointment"
            onAction={openCreateModal}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {appointments.map((item) => (
              <Card key={item.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <StatusBadge status={item.followUpStatus} />
                    <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      {item.appointmentTime}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1">{item.doctorName}</h3>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5 mb-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {item.clinicOrHospital}
                  </p>

                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1 mb-3">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Date:</span>
                      <strong>{formatDate(item.appointmentDate)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Reason:</span> {item.reason}
                    </div>
                  </div>

                  {item.notes && (
                    <div className="p-2.5 rounded bg-blue-50/60 border border-blue-200 text-xs text-blue-900">
                      <strong>Checklist & Notes:</strong> {item.notes}
                    </div>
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
          title={editingId ? 'Edit Appointment' : 'Schedule Clinical Visit'}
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
                Doctor / Clinician Name
              </label>
              <input
                type="text"
                required
                value={form.doctorName}
                onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                placeholder="e.g., Dr. Sarah Mitchell"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Hospital or Clinic Name
              </label>
              <input
                type="text"
                required
                value={form.clinicOrHospital}
                onChange={(e) => setForm({ ...form, clinicOrHospital: e.target.value })}
                placeholder="e.g., City Center Medical Pavilion, Room 402"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Visit Date
                </label>
                <input
                  type="date"
                  required
                  value={form.appointmentDate}
                  onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Time
                </label>
                <input
                  type="text"
                  required
                  value={form.appointmentTime}
                  onChange={(e) => setForm({ ...form, appointmentTime: e.target.value })}
                  placeholder="e.g., 10:30 AM"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Reason for Appointment
              </label>
              <input
                type="text"
                required
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="e.g., Annual cardiology review, discuss reflux medicine adjustment"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Follow-up Status
              </label>
              <select
                value={form.followUpStatus}
                onChange={(e) => setForm({ ...form, followUpStatus: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="SCHEDULED">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="FOLLOW_UP_REQUIRED">Follow-up Required</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Preparation Notes & Questions for Clinician
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g., Bring symptom printout, ask about tapering dosage, fast for 8 hours prior..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                {editingId ? 'Update Appointment' : 'Save Appointment'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
