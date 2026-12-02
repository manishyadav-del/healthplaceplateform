'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { POST_TYPES } from '@/lib/community/safety';
import { ShieldCheck, Eye } from 'lucide-react';

const SHAREABLE_CATEGORIES = [
  { id: 'symptoms', label: 'Symptom Summary' },
  { id: 'measurements', label: 'Measurement Summary' },
  { id: 'nutrition', label: 'Nutrition Progress' },
  { id: 'hydration', label: 'Hydration Progress' },
  { id: 'sleep', label: 'Sleep Progress' },
  { id: 'milestones', label: 'Recovery Milestone' },
];

export default function CreateCommunityPostPage() {
  const router = useRouter();
  const [communities, setCommunities] = useState([]);
  const [communityId, setCommunityId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState('EXPERIENCE');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [selectedJourneyItems, setSelectedJourneyItems] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/communities')
      .then((r) => r.json())
      .then((d) => {
        const list = d.communities || [];
        setCommunities(list);
        if (list.length > 0) setCommunityId(list[0].id);
      })
      .catch(() => {});
  }, []);

  function toggleShareItem(cat) {
    setSelectedJourneyItems((prev) => {
      if (prev.some((i) => i.category === cat.id)) {
        return prev.filter((i) => i.category !== cat.id);
      }
      return [...prev, { category: cat.id, label: cat.label, summary: '' }];
    });
  }

  function updateSummary(catId, value) {
    setSelectedJourneyItems((prev) =>
      prev.map((i) => (i.category === catId ? { ...i, summary: value } : i))
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const nonEmptyShared = selectedJourneyItems.filter((i) => i.summary.trim().length > 0);
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          communityId,
          title,
          content,
          postType,
          isAnonymous,
          sharedJourney: nonEmptyShared.length > 0 ? { items: nonEmptyShared } : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to publish post.');
        return;
      }
      router.push(`/communities/${data.post.community.slug}/posts/${data.post.id}`);
    } catch {
      setError('Network error while publishing post.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-6 space-y-5">
            <h1 className="text-2xl font-extrabold text-slate-900">Share with Your Community</h1>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Community</label>
                  <select
                    value={communityId}
                    onChange={(e) => setCommunityId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {communities.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Post Type</label>
                  <select
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {POST_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  placeholder="Share a clear topic title..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Content</label>
                <textarea
                  required
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  placeholder="Share your experience or question..."
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                />
                <span>Post anonymously (hides your name and author ID from other members)</span>
              </label>

              {/* Explicit Privacy-First Health Journey Sharing */}
              <div className="p-4 rounded-xl bg-teal-50/50 border border-teal-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-900">
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>Optional: Explicitly Share Selected Health Journey Progress</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Private records remain private by default. Only text you explicitly enter and preview below will be visible. Medical documents are never attached.
                </p>
                <div className="flex flex-wrap gap-2">
                  {SHAREABLE_CATEGORIES.map((cat) => {
                    const active = selectedJourneyItems.some((i) => i.category === cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleShareItem(cat)}
                        className={`px-2.5 py-1 rounded text-xs border ${
                          active ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
                {selectedJourneyItems.map((item) => (
                  <div key={item.category} className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      {item.label} (visible in post)
                    </label>
                    <input
                      type="text"
                      value={item.summary}
                      onChange={(e) => updateSummary(item.category, e.target.value)}
                      placeholder={`Enter ${item.label.toLowerCase()} you want to share...`}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                ))}
              </div>

              {showPreview && (
                <div className="p-4 rounded-xl border border-slate-300 bg-slate-50 space-y-2 text-xs">
                  <div className="font-bold text-slate-900">Publication Preview ({postType})</div>
                  <div className="text-sm font-bold">{title || '(Untitled)'}</div>
                  <p className="text-slate-700 whitespace-pre-wrap">{content}</p>
                </div>
              )}

              {error && <p className="text-xs text-rose-600">{error}</p>}

              <div className="flex items-center gap-3">
                <Button type="button" variant="outline" onClick={() => setShowPreview(!showPreview)}>
                  <Eye className="w-4 h-4 mr-1" /> {showPreview ? 'Hide Preview' : 'Preview Before Publishing'}
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Publishing...' : 'Publish Post'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
