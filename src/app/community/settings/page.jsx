'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { COMMUNITY_CATEGORIES } from '@/lib/community/safety';
import { Settings, Award, ArrowLeft, Shield } from 'lucide-react';

export default function CommunitySettingsPage() {
  const { addToast } = useToast();
  const [prefs, setPrefs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadPrefs = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/community/preferences', { cache: 'no-store', signal });
      if (!res.ok) throw new Error('Unable to load community preferences.');
      const d = await res.json();
      setPrefs(d.preferences);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err.message || 'Failed to load preferences.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadPrefs(controller.signal);
    return () => controller.abort();
  }, [loadPrefs]);

  async function save(updated) {
    setSaving(true);
    try {
      const res = await fetch('/api/community/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        const d = await res.json();
        setPrefs(d.preferences);
        addToast('Preferences updated');
      } else {
        addToast('Failed to save preferences', 'error');
      }
    } finally {
      setSaving(false);
    }
  }

  function toggleTopic(topic) {
    const current = prefs?.selectedTopics || [];
    const next = current.includes(topic) ? current.filter((t) => t !== topic) : [...current, topic];
    save({ selectedTopics: next });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold text-[#17251E] flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-[#124B35]" aria-hidden="true" />
            <span>Community Privacy, Matching &amp; Notifications</span>
          </h1>
          <div className="flex gap-2">
            <Link href="/community/feed">
              <Button variant="outline" size="sm">
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Feed
              </Button>
            </Link>
            <Link href="/dashboard/settings">
              <Button variant="outline" size="sm">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" /> Account &amp; Blocks
              </Button>
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-36 rounded-xl" />
            <Skeleton className="h-36 rounded-xl" />
          </div>
        ) : error || !prefs ? (
          <ErrorState message={error || 'Sign in to manage community preferences.'} onRetry={() => loadPrefs()} />
        ) : (
          <div className="space-y-6">
            <Card className="rounded-xl">
              <CardContent className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#17251E]">Similar-Interest Matching (Opt-In)</h2>
                    <p className="text-xs text-[#5E7066] mt-0.5">
                      Uses only your manually selected topics below — never private health records.
                    </p>
                  </div>
                  <Button
                    variant={prefs.allowMatching ? 'primary' : 'outline'}
                    size="sm"
                    disabled={saving}
                    onClick={() => save({ allowMatching: !prefs.allowMatching })}
                  >
                    {prefs.allowMatching ? 'Enabled' : 'Disabled'}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {COMMUNITY_CATEGORIES.map((cat) => {
                    const active = (prefs.selectedTopics || []).includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleTopic(cat)}
                        className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#124B35] text-white border-[#124B35]'
                            : 'bg-white text-[#17251E] border-[#DCE8E0] hover:border-[#124B35]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl">
              <CardContent className="p-6 space-y-3">
                <h2 className="text-sm font-bold text-[#17251E]">Notification Preferences</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {[
                    ['notifyComments', 'Comments & Replies'],
                    ['notifyReactions', 'Helpful Reactions'],
                    ['notifyFollowers', 'New Followers'],
                    ['notifyMessages', 'Direct & Group Messages'],
                  ].map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center gap-2.5 p-3 rounded-lg border border-[#E5ECE7] bg-[#F7F9F7] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={!!prefs[key]}
                        onChange={(e) => save({ [key]: e.target.checked })}
                        className="accent-[#124B35]"
                      />
                      <span className="font-medium text-[#17251E]">{label}</span>
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl">
              <CardContent className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm font-bold text-[#17251E]">
                  <Award className="w-5 h-5 text-[#E8A23A]" aria-hidden="true" />
                  <span>Optional Learning Streak: {prefs.learningStreak || 0} days</span>
                </div>
                <Button size="sm" variant="outline" onClick={() => save({ recordLearningActivity: true })}>
                  Log Daily Learning Milestone
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
