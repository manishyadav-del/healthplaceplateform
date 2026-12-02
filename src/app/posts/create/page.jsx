'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  ArrowLeft,
  Send,
  AlertCircle,
  EyeOff,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

function CreatePostForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedCommunity = searchParams.get('community') || '';

  const [communities, setCommunities] = useState([]);
  const [communityId, setCommunityId] = useState(preselectedCommunity);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [visibility, setVisibility] = useState('PUBLIC');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadCommunities() {
      try {
        const res = await fetch('/api/communities');
        if (res.ok) {
          const d = await res.json();
          setCommunities(d.communities || []);
          if (!communityId && d.communities?.length > 0) {
            setCommunityId(d.communities[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load communities:', err);
      }
    }
    loadCommunities();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!communityId) {
      setError('Please select a health circle');
      return;
    }
    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters');
      return;
    }
    if (content.trim().length < 10) {
      setError('Content must be at least 10 characters');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          communityId,
          title: title.trim(),
          content: content.trim(),
          isAnonymous,
          visibility,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.push('/login');
          return;
        }
        throw new Error(data.error || 'Failed to publish post');
      }

      router.push(`/communities/${data.post.community?.slug || ''}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/communities"
        className="inline-flex items-center gap-1.5 text-xs text-teal-600 hover:text-teal-700 font-medium"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Communities
      </Link>

      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
          Start a Community Discussion
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Ask health questions, share personal recovery milestones, or seek peer support.
        </p>
      </div>

      <Card className="p-6 md:p-8">
        {error && (
          <div className="mb-6 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Community select */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Health Circle
            </label>
            <select
              required
              value={communityId}
              onChange={(e) => setCommunityId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="" disabled>
                Choose a community...
              </option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.category})
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Discussion Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., What morning habits helped relieve your reflux symptoms?"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Your Story or Question
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe your context, questions, or observations. Do not include sensitive contact information or prescription scans..."
              className="w-full p-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Privacy and Anonymity Options */}
          <div className="pt-2 p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="mt-1 rounded text-teal-600 focus:ring-teal-500"
              />
              <div>
                <span className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                  <EyeOff className="w-4 h-4 text-slate-500" />
                  Post Anonymously
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your name and profile avatar will be hidden from other community members.
                </p>
              </div>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => router.back()} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={loading} className="gap-2">
              <Send className="w-4 h-4" />
              Publish Discussion
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function CreatePostPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 py-10 md:py-16">
        <Suspense fallback={<LoadingSpinner text="Loading discussion editor..." />}>
          <CreatePostForm />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
