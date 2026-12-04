'use client';

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  FileText,
  UploadCloud,
  Download,
  Trash2,
  FileCheck,
  AlertCircle,
  File,
  ShieldCheck,
  Eye,
  Search,
  Building,
  Tag,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

const CATEGORIES = [
  { value: 'LAB_REPORT', label: 'Blood & Lab Test' },
  { value: 'SCAN_IMAGING', label: 'Ultrasound, CT & MRI' },
  { value: 'PRESCRIPTION', label: 'Clinician Prescription' },
  { value: 'DISCHARGE_SUMMARY', label: 'Discharge Summary' },
  { value: 'VACCINATION', label: 'Immunization Record' },
  { value: 'OTHER', label: 'Other Medical Record' },
];

export default function DocumentVaultPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  const [search, setSearch] = useState('');

  // Form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('LAB_REPORT');
  const [documentDate, setDocumentDate] = useState(new Date().toISOString().split('T')[0]);
  const [facilityName, setFacilityName] = useState('');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadDocuments = async (signal) => {
    try {
      let url = '/api/journey/documents';
      const params = new URLSearchParams();
      if (filterCategory) params.append('category', filterCategory);
      if (search.trim()) params.append('search', search.trim());
      const q = params.toString();
      if (q) url += `?${q}`;

      const res = await fetch(url, { signal });
      if (res.ok) {
        const d = await res.json();
        setDocuments(d.documents || []);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Documents load error:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadDocuments(controller.signal);
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filterCategory, search]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!file) {
      setError('Please choose a file to upload');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds the 10MB size limit.');
      return;
    }
    if (!title.trim()) {
      setError('Document title is required');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('category', category);
      formData.append('documentDate', documentDate);
      formData.append('facilityName', facilityName.trim());
      formData.append('tags', tags.trim());

      const res = await fetch('/api/journey/documents', {
        method: 'POST',
        body: formData,
      });

      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to upload document');

      setUploadModalOpen(false);
      setTitle('');
      setDescription('');
      setFacilityName('');
      setTags('');
      setFile(null);
      loadDocuments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to permanently delete this health document?')) return;
    try {
      const res = await fetch(`/api/journey/documents/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadDocuments();
      }
    } catch (err) {
      console.error('Delete document error:', err);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Health Document Vault
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-100 text-teal-800 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Private Storage
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Encrypted private archive for lab blood tests, imaging scans, and clinician prescriptions.
            </p>
          </div>
          <Button variant="primary" onClick={() => setUploadModalOpen(true)} className="gap-2">
            <UploadCloud className="w-4 h-4" />
            Upload Document
          </Button>
        </div>

        {/* Search & Category Filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search documents by title, clinic/lab name, or tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-teal-500 shadow-xs"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setFilterCategory('')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                filterCategory === ''
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              All Vault Records
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                onClick={() => setFilterCategory(c.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  filterCategory === c.value
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Documents Grid */}
        {loading ? (
          <LoadingSpinner text="Decrypting private document records..." />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No documents found"
            description="Upload blood panels, ultrasound scans, or clinical discharge summaries to keep all your medical records in one secure vault."
            actionLabel="Upload First Document"
            onAction={() => setUploadModalOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((doc) => (
              <Card key={doc.id} className="p-5 flex flex-col justify-between border-slate-200">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 uppercase tracking-wider">
                      {doc.category.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatDate(doc.documentDate || doc.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-start gap-3 mb-2">
                    <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center flex-shrink-0">
                      <File className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-slate-900 truncate" title={doc.title}>
                        {doc.title}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {doc.fileType.split('/')[1]?.toUpperCase() || 'DOCUMENT'} • {formatFileSize(doc.fileSize)}
                      </p>
                    </div>
                  </div>

                  {doc.facilityName && (
                    <p className="text-xs text-slate-600 flex items-center gap-1 mb-1 font-medium">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      {doc.facilityName}
                    </p>
                  )}

                  {doc.tags && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {doc.tags.split(',').map((t, idx) => (
                        <span key={idx} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          #{t.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  {doc.description && (
                    <p className="text-xs text-slate-600 line-clamp-2 mt-1">{doc.description}</p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-teal-700 font-medium flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600" /> Private Vault
                  </span>

                  <div className="flex items-center gap-2">
                    <a
                      href={doc.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 transition"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                      title="Delete document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Upload Modal */}
        <Modal
          isOpen={uploadModalOpen}
          onClose={() => setUploadModalOpen(false)}
          title="Upload Medical Document"
        >
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Document Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Fasting Lipid Panel & HbA1c Report"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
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
                  Report Date
                </label>
                <input
                  type="date"
                  value={documentDate}
                  onChange={(e) => setDocumentDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Hospital / Laboratory Name
                </label>
                <input
                  type="text"
                  value={facilityName}
                  onChange={(e) => setFacilityName(e.target.value)}
                  placeholder="e.g., Quest Diagnostics, City General"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="e.g., blood, cholesterol, annual"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Clinical Context / Notes
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Routine check ordered by Dr. Sarah Mitchell..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* File dropzone */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Attach Medical File (PDF, PNG, JPG, DOCX up to 10MB)
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-lg hover:border-teal-500 transition">
                <div className="space-y-1 text-center">
                  <UploadCloud className="mx-auto h-10 w-10 text-slate-400" />
                  <div className="flex text-sm text-slate-600">
                    <label
                      htmlFor="file-upload"
                      className="relative cursor-pointer rounded-md font-medium text-teal-600 hover:text-teal-500"
                    >
                      <span>Choose a file</span>
                      <input
                        id="file-upload"
                        name="file-upload"
                        type="file"
                        className="sr-only"
                        accept=".pdf,.png,.jpg,.jpeg,.docx"
                        onChange={(e) => setFile(e.target.files[0])}
                      />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-slate-400">
                    {file ? (
                      <span className="font-semibold text-teal-600">{file.name}</span>
                    ) : (
                      'PDF, PNG, JPG up to 10MB'
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
              <Button type="button" variant="outline" onClick={() => setUploadModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Securely Upload
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
