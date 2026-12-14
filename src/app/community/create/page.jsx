'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { POST_TYPES } from '@/lib/community/safety';
import { ShieldCheck, Eye, ArrowLeft } from 'lucide-react';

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
    const controller = new AbortController();
    fetch('/api/communities', { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        const list = d.communities || [];
        setCommunities(list);
        if (list.length > 0) setCommunityId(list[0].id);
      })
      .catch(() => {});
    return () => controller.abort();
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
    if (submitting) return;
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
      if (res.status === 401) {
        router.push('/login');
        return;
      }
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
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 space-y-4">
        <Link
          href="/community/feed"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#124B35] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Back to Community Feed
        </Link>

        <Card className="rounded-xl">
          <CardContent className="p-6 space-y-5">
            <div>
              <h1 className="text-2xl font-extrabold text-[#17251E]">Share with Your Community</h1>
              <p className="text-xs text-[#718078] mt-1">
                Ask questions, share personal experiences, and support peers. Do not share medical prescriptions or diagnoses.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="post-community" className="block text-xs font-semibold text-[#17251E] mb-1">
                    Community
                  </label>
                  <select
                    id="post-community"
                    value={communityId}
                    onChange={(e) => setCommunityId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E0] rounded-lg text-[#17251E] focus:outline-none focus:border-[#124B35]"
                  >
                    {communities.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="post-type" className="block text-xs font-semibold text-[#17251E] mb-1">
                    Post Type
                  </label>
                  <select
                    id="post-type"
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E0] rounded-lg text-[#17251E] focus:outline-none focus:border-[#124B35]"
                  >
                    {POST_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="post-title" className="block text-xs font-semibold text-[#17251E] mb-1">
                  Title
                </label>
                <input
                  id="post-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E0] rounded-lg text-[#17251E] focus:outline-none focus:border-[#124B35]"
                  placeholder="Share a clear topic title..."
                />
              </div>

              <div>
                <label htmlFor="post-content" className="block text-xs font-semibold text-[#17251E] mb-1">
                  Content
                </label>
                <textarea
                  id="post-content"
                  required
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#DCE8E0] rounded-lg text-[#17251E] focus:outline-none focus:border-[#124B35]"
                  placeholder="Share your experience or question..."
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#17251E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="accent-[#124B35]"
                />
                <span>Post anonymously (hides your name and author ID from other members)</span>
              </label>

              {/* Explicit Privacy-First Health Journey Sharing */}
              <div className="p-4 rounded-xl bg-[#E8F5E9]/60 border border-[#C5E1C8] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#124B35]">
                  <ShieldCheck className="w-4 h-4 text-[#1D7650]" aria-hidden="true" />
                  <span>Optional: Explicitly Share Selected Health Journey Progress</span>
                </div>
                <p className="text-[11px] text-[#4A5E53]">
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
                        className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#124B35] text-white border-[#124B35]'
                            : 'bg-white text-[#17251E] border-[#DCE8E0] hover:border-[#124B35]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
                {selectedJourneyItems.map((item) => (
                  <div key={item.category} className="space-y-1">
                    <label className="block text-[11px] font-semibold text-[#17251E]">
                      {item.label} (visible in post)
                    </label>
                    <input
                      type="text"
                      value={item.summary}
                      onChange={(e) => updateSummary(item.category, e.target.value)}
                      placeholder={`Enter ${item.label.toLowerCase()} you want to share...`}
                      className="w-full px-3 py-1.5 text-xs border border-[#DCE8E0] rounded-lg bg-white focus:outline-none focus:border-[#124B35]"
                    />
                  </div>
                ))}
              </div>

              {showPreview && (
                <div className="p-4 rounded-xl border border-[#DCE8E0] bg-[#F7F9F7] space-y-2 text-xs">
                  <div className="font-bold text-[#124B35]">Publication Preview ({postType})</div>
                  <div className="text-sm font-bold text-[#17251E]">{title || '(Untitled)'}</div>
                  <p className="text-[#4A5E53] whitespace-pre-wrap">{content}</p>
                </div>
              )}

              {error && (
                <div role="alert" className="p-3 rounded-lg bg-[#FDECEC] border border-[#F5C2C0] text-xs text-[#D9534F]">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" onClick={() => setShowPreview(!showPreview)}>
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  {showPreview ? 'Hide Preview' : 'Preview Before Publishing'}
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
