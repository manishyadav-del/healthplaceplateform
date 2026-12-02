'use client';

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { COMMUNITY_CATEGORIES } from '@/lib/community/safety';
import { Settings, Award } from 'lucide-react';

export default function CommunitySettingsPage() {
  const [prefs, setPrefs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/community/preferences', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setPrefs(d.preferences))
      .finally(() => setLoading(false));
  }, []);

  async function save(updated) {
    setSaving(true);
    const res = await fetch('/api/community/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (res.ok) {
      const d = await res.json();
      setPrefs(d.preferences);
    }
    setSaving(false);
  }

  function toggleTopic(topic) {
    const current = prefs?.selectedTopics || [];
    const next = current.includes(topic) ? current.filter((t) => t !== topic) : [...current, topic];
    save({ selectedTopics: next });
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-teal-600" />
          <span>Community Privacy, Matching & Notification Settings</span>
        </h1>
        {loading || !prefs ? (
          <LoadingSpinner text="Loading preferences..." />
        ) : (
          <div className="space-y-6">
            <Card>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Similar-Experience Matching (Opt-In)</h2>
                    <p className="text-xs text-slate-500">
                      Uses only your manually selected topics below — never private health records.
                    </p>
                  </div>
                  <Button
                    variant={prefs.allowMatching ? 'default' : 'outline'}
                    disabled={saving}
                    onClick={() => save({ allowMatching: !prefs.allowMatching })}
                  >
                    {prefs.allowMatching ? 'Enabled' : 'Disabled'}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {COMMUNITY_CATEGORIES.map((cat) => {
                    const active = (prefs.selectedTopics || []).includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleTopic(cat)}
                        className={`px-2.5 py-1 rounded text-xs border ${
                          active ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Notification Preferences</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {[
                    ['notifyComments', 'Comments & Replies'],
                    ['notifyReactions', 'Helpful Reactions'],
                    ['notifyFollowers', 'New Followers'],
                    ['notifyMessages', 'Direct & Group Messages'],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 p-2.5 rounded border border-slate-200 bg-white">
                      <input
                        type="checkbox"
                        checked={!!prefs[key]}
                        onChange={(e) => save({ [key]: e.target.checked })}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Award className="w-5 h-5 text-amber-500" />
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
