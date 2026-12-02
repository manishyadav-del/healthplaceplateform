'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  BookMarked,
  Plus,
  Calendar,
  Smile,
  Edit,
  Trash2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

const MOODS = [
  { value: 'GREAT', label: 'Great', emoji: '😄', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: 'GOOD', label: 'Good', emoji: '🙂', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  { value: 'NEUTRAL', label: 'Neutral', emoji: '😐', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  { value: 'TIRED', label: 'Fatigued', emoji: '🥱', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: 'PAIN', label: 'In Pain', emoji: '😣', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  { value: 'UNWELL', label: 'Unwell', emoji: '🤒', color: 'bg-purple-50 text-purple-700 border-purple-200' },
];

export default function HealthJournalPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMood, setFilterMood] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    title: '',
    entryDate: new Date().toISOString().split('T')[0],
    mood: 'GOOD',
    content: '',
    wellnessNotes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadJournal = async () => {
    try {
      let url = '/api/journey/journal';
      if (filterMood) url += `?mood=${filterMood}`;
      const res = await fetch(url);
      if (res.ok) {
        const d = await res.json();
        setEntries(d.entries || []);
      }
    } catch (err) {
      console.error('Journal load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJournal();
  }, [filterMood]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      title: '',
      entryDate: new Date().toISOString().split('T')[0],
      mood: 'GOOD',
      content: '',
      wellnessNotes: '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      entryDate: item.entryDate ? new Date(item.entryDate).toISOString().split('T')[0] : '',
      mood: item.mood,
      content: item.content,
      wellnessNotes: item.wellnessNotes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      setError('Title and journal content are required');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const url = editingId ? `/api/journey/journal/${editingId}` : '/api/journey/journal';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save journal entry');

      setModalOpen(false);
      loadJournal();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this journal entry?')) return;
    try {
      const res = await fetch(`/api/journey/journal/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadJournal();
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
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Health Journal</h1>
            <p className="text-sm text-slate-500 mt-1">
              Your private daily health space. Reflect on mental well-being, energy levels, and bodily comfort.
            </p>
          </div>
          <Button variant="primary" onClick={openCreateModal} className="gap-2">
            <Plus className="w-4 h-4" />
            New Entry
          </Button>
        </div>

        {/* Mood filter pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setFilterMood('')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
              filterMood === ''
                ? 'bg-slate-900 text-white font-semibold'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Moods
          </button>
          {MOODS.map((m) => (
            <button
              key={m.value}
              onClick={() => setFilterMood(m.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition ${
                filterMood === m.value
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{m.emoji}</span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        {/* Journal Entries List */}
        {loading ? (
          <LoadingSpinner text="Retrieving personal journal..." />
        ) : entries.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="No health journal entries recorded"
            description="Daily journaling helps uncover correlations between lifestyle, stress, and physical health."
            actionLabel="Write First Entry"
            onAction={openCreateModal}
          />
        ) : (
          <div className="space-y-4">
            {entries.map((item) => {
              const moodMeta = MOODS.find((m) => m.value === item.mood) || MOODS[1];
              return (
                <Card key={item.id} className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${moodMeta.color}`}
                      >
                        <span>{moodMeta.emoji}</span>
                        <span>{moodMeta.label}</span>
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    </div>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(item.entryDate)}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line mb-4">
                    {item.content}
                  </p>

                  {item.wellnessNotes && (
                    <div className="p-3 rounded-lg bg-teal-50/60 border border-teal-200 text-xs text-teal-900 flex items-start gap-2 mb-3">
                      <Sparkles className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <strong>Wellness Habits & Factors:</strong> {item.wellnessNotes}
                      </div>
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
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
              );
            })}
          </div>
        )}

        {/* Modal */}
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingId ? 'Edit Journal Entry' : 'New Health Reflection'}
        >
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Entry Date
                </label>
                <input
                  type="date"
                  required
                  value={form.entryDate}
                  onChange={(e) => setForm({ ...form, entryDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Current Mood / Vitality
                </label>
                <select
                  value={form.mood}
                  onChange={(e) => setForm({ ...form, mood: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                >
                  {MOODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.emoji} {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Reflection Title
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Calmer digestion after avoiding late dinner"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Personal Observations & Feelings
              </label>
              <textarea
                required
                rows={5}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="How did you feel today? Note physical comfort, mental clarity, stress levels, or workout responses..."
                className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Wellness Habits (Sleep, Hydration, Nutrition)
              </label>
              <input
                type="text"
                value={form.wellnessNotes}
                onChange={(e) => setForm({ ...form, wellnessNotes: e.target.value })}
                placeholder="e.g., Slept 7.5 hours, drank 2.5L water, 30 min brisk walk"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                {editingId ? 'Update Entry' : 'Save Reflection'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
