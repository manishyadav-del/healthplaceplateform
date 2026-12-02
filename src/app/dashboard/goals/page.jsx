'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Target,
  Plus,
  Calendar,
  CheckCircle2,
  Award,
  Sparkles,
  Edit,
  Trash2,
  AlertCircle,
  Flame,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

const CATEGORIES = [
  { value: 'FITNESS', label: 'Physical Activity & Cardio' },
  { value: 'NUTRITION', label: 'Nutrition & Hydration' },
  { value: 'MENTAL', label: 'Mindfulness & Stress' },
  { value: 'SLEEP', label: 'Sleep & Circadian Hygiene' },
  { value: 'RECOVERY', label: 'Physical Recovery & Mobility' },
  { value: 'GENERAL', label: 'General Vitality' },
];

const BADGES = [
  {
    id: 'first_goal',
    title: 'Milestone Initiator',
    description: 'Created your first personal wellness milestone',
    icon: '🎯',
    color: 'from-amber-400 to-amber-600',
  },
  {
    id: 'hydration',
    title: 'Hydration Anchor',
    description: 'Consistently logged daily water intake',
    icon: '💧',
    color: 'from-blue-400 to-blue-600',
  },
  {
    id: 'sleep_master',
    title: 'Circadian Champion',
    description: 'Maintained 10:30 PM digital sunset protocol',
    icon: '🌙',
    color: 'from-indigo-400 to-indigo-600',
  },
  {
    id: 'streak',
    title: '7-Day Reflection Streak',
    description: 'Logged health reflections for 7 consecutive days',
    icon: '🔥',
    color: 'from-rose-400 to-rose-600',
  },
];

export default function GoalsAndWellnessPage() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'GENERAL',
    targetDate: '',
    progress: 0,
    isCompleted: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadGoals = async () => {
    try {
      const res = await fetch('/api/journey/goals');
      if (res.ok) {
        const d = await res.json();
        setGoals(d.goals || []);
      }
    } catch (err) {
      console.error('Goals load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGoals();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      title: '',
      description: '',
      category: 'GENERAL',
      targetDate: '',
      progress: 0,
      isCompleted: false,
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      description: item.description || '',
      category: item.category,
      targetDate: item.targetDate ? new Date(item.targetDate).toISOString().split('T')[0] : '',
      progress: item.progress || 0,
      isCompleted: item.isCompleted || false,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Goal title is required');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const url = editingId ? `/api/journey/goals/${editingId}` : '/api/journey/goals';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          progress: Number(form.progress),
        }),
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save goal');

      setModalOpen(false);
      loadGoals();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleComplete = async (goal) => {
    try {
      const updatedStatus = !goal.isCompleted;
      const res = await fetch(`/api/journey/goals/${goal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isCompleted: updatedStatus,
          progress: updatedStatus ? 100 : goal.progress,
        }),
      });
      if (res.ok) {
        loadGoals();
      }
    } catch (err) {
      console.error('Toggle complete error:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this goal?')) return;
    try {
      const res = await fetch(`/api/journey/goals/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadGoals();
      }
    } catch (err) {
      console.error('Delete goal error:', err);
    }
  };

  const completedCount = goals.filter((g) => g.isCompleted).length;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Pillar 4: Improve
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Personal Wellness Goals & Badges
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Set realistic targets, measure daily progress, and stay motivated on your health journey.
            </p>
          </div>
          <Button variant="primary" onClick={openCreateModal} className="gap-2">
            <Plus className="w-4 h-4" />
            Create Wellness Goal
          </Button>
        </div>

        {/* Motivational Achievement Badges Showcase */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 rounded-2xl p-6 text-white space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">Wellness Achievement Badges</h3>
            </div>
            <span className="text-xs text-slate-400">
              {completedCount > 0 ? `${completedCount} Milestones Reached` : 'Start achieving milestones'}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {BADGES.map((b, i) => {
              const isUnlocked = i === 0 ? goals.length > 0 : completedCount >= i;
              return (
                <div
                  key={b.id}
                  className={`p-3.5 rounded-xl border transition ${
                    isUnlocked
                      ? 'bg-white/10 border-white/20 text-white'
                      : 'bg-black/20 border-white/5 opacity-40 text-slate-400'
                  }`}
                >
                  <div className="text-2xl mb-1.5">{b.icon}</div>
                  <p className="text-xs font-bold leading-tight truncate">{b.title}</p>
                  <p className="text-[10px] text-slate-300 mt-1 leading-snug line-clamp-2">
                    {b.description}
                  </p>
                  <span
                    className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded ${
                      isUnlocked ? 'bg-amber-400/20 text-amber-300' : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {isUnlocked ? 'Unlocked ✓' : 'In Progress'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Goals List */}
        {loading ? (
          <LoadingSpinner text="Retrieving wellness goals..." />
        ) : goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No wellness goals set yet"
            description="Setting small, achievable milestones (like 2L hydration or 150 minutes of walking) improves long-term outcomes."
            actionLabel="Create First Goal"
            onAction={openCreateModal}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map((goal) => (
              <Card key={goal.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                      {goal.category}
                    </span>
                    {goal.targetDate && (
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Target: {formatDate(goal.targetDate)}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`text-base font-bold mb-1 ${
                      goal.isCompleted ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {goal.title}
                  </h3>

                  {goal.description && (
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      {goal.description}
                    </p>
                  )}

                  {/* Progress bar */}
                  <div className="space-y-1.5 mb-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">Progress</span>
                      <strong className="text-slate-900">{goal.progress}%</strong>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          goal.isCompleted ? 'bg-emerald-500' : 'bg-teal-600'
                        }`}
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => toggleComplete(goal)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded flex items-center gap-1.5 transition ${
                      goal.isCompleted
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {goal.isCompleted ? 'Completed ✓' : 'Mark as Done'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(goal)}
                      className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded"
                      title="Edit goal"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                      title="Delete goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Modal */}
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingId ? 'Edit Wellness Goal' : 'Create Wellness Goal'}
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
                Goal Title
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Drink 2.5L Water Daily, 150 min Zone 2 Walking"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Target Date (Optional)
                </label>
                <input
                  type="date"
                  value={form.targetDate}
                  onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Description / Action Plan
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe your strategy or measurable routine..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Current Progress ({form.progress}%)
                </label>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={form.progress}
                onChange={(e) =>
                  setForm({
                    ...form,
                    progress: e.target.value,
                    isCompleted: Number(e.target.value) === 100,
                  })
                }
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                {editingId ? 'Update Goal' : 'Save Goal'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
