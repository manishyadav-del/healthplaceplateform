'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  Stethoscope,
  Plus,
  Search,
  Edit2,
  Trash2,
  ExternalLink,
  X,
} from 'lucide-react';

const CONDITION_CATEGORIES = [
  'Cardiovascular',
  'Digestive Health',
  'Mental Wellbeing',
  'Metabolic & Endocrine',
  'Respiratory',
  'Autoimmune & Chronic Pain',
  'General Health',
];

export default function AdminConditionsPage() {
  const [conditions, setConditions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CONDITION_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadConditions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      const res = await fetch(`/api/admin/conditions?${params.toString()}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Unable to load conditions.');
      const data = await res.json();
      setConditions(data.conditions || []);
    } catch (err) {
      setError(err.message || 'Failed to load conditions.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadConditions();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadConditions]);

  const openCreateForm = () => {
    setEditingId(null);
    setName('');
    setCategory(CONDITION_CATEGORIES[0]);
    setDescription('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    setName(item.name);
    setCategory(item.category);
    setDescription(item.description);
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const res = await fetch('/api/admin/conditions', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          name,
          category,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save condition.');
      }
      setFormOpen(false);
      loadConditions();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/conditions?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDeleteTarget(null);
        loadConditions();
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#176b53]">
              NAVBAR &bull; CONDITIONS DIRECTORY
            </p>
            <h1 className="text-2xl font-extrabold text-[#18372f] tracking-tight mt-1">
              Manage Conditions
            </h1>
            <p className="text-sm text-[#718078] mt-0.5">
              Create, update, and organize condition pages visible in the Conditions navbar directory.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/conditions"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[7px] border border-[#e5ece7] bg-white text-xs font-semibold text-[#18372f] hover:border-[#176b53]"
            >
              View Live Page
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Button onClick={openCreateForm} className="gap-1.5 bg-[#176b53] hover:bg-[#124b3b]">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Condition
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#718078] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conditions..."
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#e5ece7] rounded-[7px] text-[#18372f] focus:outline-none focus:border-[#176b53]"
          />
        </div>

        {/* Create / Edit Form */}
        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#e5ece7] rounded-xl p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#18372f]">
                {editingId ? 'Edit Condition' : 'Add New Condition'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close form"
                className="p-1 text-[#718078] hover:text-[#18372f]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-red-50 border border-[#D9534F]/30 text-xs text-[#D9534F]">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#18372f] mb-1">
                  Condition Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Type 2 Diabetes"
                  className="w-full h-10 px-3 text-sm border border-[#e5ece7] rounded-[7px] focus:outline-none focus:border-[#176b53]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#18372f] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-[#e5ece7] rounded-[7px] bg-white focus:outline-none focus:border-[#176b53]"
                >
                  {CONDITION_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18372f] mb-1">
                Description
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Plain-language overview shown on the Conditions directory and detail page..."
                className="w-full p-3 text-sm border border-[#e5ece7] rounded-[7px] focus:outline-none focus:border-[#176b53]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                loading={saving}
                className="bg-[#176b53] hover:bg-[#124b3b] text-white"
              >
                {editingId ? 'Save Changes' : 'Create Condition'}
              </Button>
            </div>
          </form>
        )}

        {/* Conditions List */}
        {loading ? (
          <LoadingSpinner text="Loading conditions..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadConditions} />
        ) : conditions.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="No conditions found"
            description="Add a condition to populate the public Conditions directory."
            actionLabel="Add Condition"
            onAction={openCreateForm}
          />
        ) : (
          <div className="bg-white border border-[#e5ece7] rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[620px]">
              <thead className="bg-[#f7f9f7] border-b border-[#e5ece7] text-[#718078] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Condition</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f5f2]">
                {conditions.map((item) => (
                  <tr key={item.id} className="hover:bg-[#fbfaf6]">
                    <td className="px-5 py-3.5 font-bold text-[#18372f]">
                      <Link
                        href={`/conditions/${item.slug}`}
                        className="hover:text-[#176b53] hover:underline"
                      >
                        {item.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#e5eee6] text-[#176b53] font-semibold text-[11px]">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[#718078] max-w-md truncate">
                      {item.description}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        aria-label={`Edit ${item.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[#176b53] hover:bg-[#e5eee6] mr-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[#D9534F] hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete condition?"
        message={`Are you sure you want to remove "${deleteTarget?.name}" from the Conditions directory?`}
        confirmLabel="Delete Condition"
      />
    </AdminLayout>
  );
}
