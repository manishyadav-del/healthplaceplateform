'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { FileCheck, Plus, Trash2, Edit, AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatDate } from '@/lib/utils';

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState(null);

  const [form, setForm] = useState({
    title: '',
    categoryId: '',
    excerpt: '',
    content: '',
    featuredImage: '',
    reviewerName: '',
    references: '',
    readTimeMinutes: 5,
    publicationStatus: 'PUBLISHED',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadData = async () => {
    try {
      const [artRes, catRes] = await Promise.all([
        fetch('/api/health/articles?limit=50'),
        fetch('/api/health/categories'),
      ]);

      if (artRes.ok) {
        const ad = await artRes.json();
        setArticles(ad.articles || []);
      }
      if (catRes.ok) {
        const cd = await catRes.json();
        setCategories(cd.categories || []);
        if (!form.categoryId && cd.categories?.length > 0) {
          setForm((f) => ({ ...f, categoryId: cd.categories[0].id }));
        }
      }
    } catch (err) {
      console.error('Articles load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingSlug(null);
    setForm({
      title: '',
      categoryId: categories[0]?.id || '',
      excerpt: '',
      content: '',
      featuredImage: '',
      reviewerName: '',
      references: '',
      readTimeMinutes: 5,
      publicationStatus: 'PUBLISHED',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.excerpt.trim() || !form.content.trim()) {
      setError('Title, excerpt, and comprehensive content are required');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const url = editingSlug ? `/api/health/articles/${editingSlug}` : '/api/health/articles';
      const method = editingSlug ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          readTimeMinutes: Number(form.readTimeMinutes),
        }),
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to publish article');

      setModalOpen(false);
      setMessage('Health article published successfully!');
      setTimeout(() => setMessage(''), 3000);
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (slug) => {
    if (!confirm('Are you sure you want to delete this clinical article?')) return;
    try {
      const res = await fetch(`/api/health/articles/${slug}`, { method: 'DELETE' });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Health Articles & Clinical Review
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Author, edit, and approve evidence-based educational articles and medical guidelines.
            </p>
          </div>
          <Button variant="primary" onClick={openCreateModal} className="gap-2">
            <Plus className="w-4 h-4" />
            Publish Article
          </Button>
        </div>

        {message && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {loading ? (
          <LoadingSpinner text="Retrieving clinical library..." />
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Article Title</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Clinical Reviewer</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Published</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {articles.map((art) => (
                    <tr key={art.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3.5 max-w-xs">
                        <Link
                          href={`/health/articles/${art.slug}`}
                          className="font-bold text-slate-900 hover:text-teal-600 truncate block"
                        >
                          {art.title}
                        </Link>
                        <p className="text-slate-400 truncate">{art.excerpt}</p>
                      </td>

                      <td className="px-6 py-3.5">
                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-medium">
                          {art.category?.name}
                        </span>
                      </td>

                      <td className="px-6 py-3.5 text-slate-700 font-medium">
                        {art.reviewerName || 'Unassigned'}
                      </td>

                      <td className="px-6 py-3.5">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          {art.publicationStatus}
                        </span>
                      </td>

                      <td className="px-6 py-3.5 text-slate-500">{formatDate(art.createdAt)}</td>

                      <td className="px-6 py-3.5 text-right space-x-2">
                        <Link
                          href={`/health/articles/${art.slug}`}
                          target="_blank"
                          className="text-slate-400 hover:text-teal-600 inline-block p-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => handleDelete(art.slug)}
                          className="text-slate-400 hover:text-rose-600 inline-block p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Modal */}
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Publish Health Article"
          maxWidth="max-w-2xl"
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
                Article Title
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Understanding Circadian Rhythms and Metabolic Health"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Health Category
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Estimated Read Time (Minutes)
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={form.readTimeMinutes}
                  onChange={(e) => setForm({ ...form, readTimeMinutes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Executive Excerpt (Summary)
              </label>
              <textarea
                rows={2}
                required
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                placeholder="1-2 sentences capturing core findings..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Featured Cover Image URL (Unsplash or CDN)
              </label>
              <input
                type="url"
                value={form.featuredImage}
                onChange={(e) => setForm({ ...form, featuredImage: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Clinical Content (Supports Markdown ### headings, bullets)
              </label>
              <textarea
                rows={8}
                required
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Write evidence-based educational text with physiological mechanisms and clinical protocols..."
                className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Physician Reviewer Name
                </label>
                <input
                  type="text"
                  value={form.reviewerName}
                  onChange={(e) => setForm({ ...form, reviewerName: e.target.value })}
                  placeholder="e.g., Dr. Sarah Mitchell, MD"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Publication Status
                </label>
                <select
                  value={form.publicationStatus}
                  onChange={(e) => setForm({ ...form, publicationStatus: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                >
                  <option value="PUBLISHED">PUBLISHED (Verified)</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Peer-Reviewed Citations & References
              </label>
              <textarea
                rows={2}
                value={form.references}
                onChange={(e) => setForm({ ...form, references: e.target.value })}
                placeholder="1. Journal of Clinical Gastroenterology (2024)..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3">
              <Button variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                Publish to Knowledge Hub
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AdminLayout>
  );
}
