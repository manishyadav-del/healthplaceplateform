'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Users, Search, MessageSquare, ShieldCheck, Plus, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { COMMUNITY_CATEGORIES } from '@/lib/community/safety';

export default function CommunitiesDirectoryPage() {
  const router = useRouter();
  const [communities, setCommunities] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [sort, setSort] = useState('popular');
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState(null);

  const fetchCommunities = async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (category !== 'ALL') params.set('category', category);
      if (sort) params.set('sort', sort);
      const res = await fetch(`/api/communities?${params.toString()}`);
      if (res.ok) {
        const d = await res.json();
        setCommunities(d.communities || []);
      }
    } catch (err) {
      console.error('Communities fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCommunities();
    }, 250);
    return () => clearTimeout(timer);
  }, [search, category, sort]);

  const handleToggleJoin = async (slug, isMember) => {
    setJoiningId(slug);
    try {
      const res = await fetch(`/api/communities/${slug}/join`, {
        method: isMember ? 'DELETE' : 'POST',
      });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (res.ok) {
        fetchCommunities();
      }
    } catch (err) {
      console.error('Join error:', err);
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                Pillar 3: Connect
              </span>
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
                Health Support Communities
              </h1>
              <p className="text-slate-600 text-sm md:text-base leading-relaxed">
                Connect with people navigating similar conditions. Exchange real experiences, ask questions, or post anonymously in a supportive environment.
              </p>
            </div>

            <Link href="/posts/create">
              <Button variant="primary" className="gap-2">
                <Plus className="w-4 h-4" />
                Start a Discussion
              </Button>
            </Link>
          </div>

          {/* Search, Category & Sort Controls */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search circles (e.g., digestive, mindfulness, nutrition)..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-700"
            >
              <option value="ALL">All Categories</option>
              {COMMUNITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-700"
            >
              <option value="popular">Popular (Engagement)</option>
              <option value="recent">Recently Active</option>
              <option value="recommended">Recommended (Selected Topics)</option>
              <option value="az">Alphabetical</option>
            </select>
            <Link href="/community/feed" className="px-3 py-2 text-xs font-semibold rounded-xl bg-teal-600 text-white hover:bg-teal-700 text-center">
              Community Feed
            </Link>
            <Link href="/community/create" className="px-3 py-2 text-xs font-semibold rounded-xl border border-teal-600 text-teal-700 hover:bg-teal-50 text-center">
              Share Experience
            </Link>
          </div>

          {/* Communities Grid */}
          {loading ? (
            <LoadingSpinner text="Loading health circles..." />
          ) : communities.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No communities found"
              description="Try searching with another keyword or explore all circles."
              actionLabel="Clear Search"
              onAction={() => setSearch('')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {communities.map((comm) => (
                <Card key={comm.id} hover className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                        {comm.category}
                      </span>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Users className="w-3.5 h-3.5" />
                        <span>{comm._count?.members || 0} members</span>
                      </div>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 mb-2">
                      <Link href={`/communities/${comm.slug}`} className="hover:text-teal-600 transition">
                        {comm.name}
                      </Link>
                    </h3>

                    <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed mb-4">
                      {comm.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                      {comm._count?.posts || 0} discussions
                    </span>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={comm.isMember ? 'outline' : 'primary'}
                        loading={joiningId === comm.slug}
                        onClick={() => handleToggleJoin(comm.slug, comm.isMember)}
                      >
                        {comm.isMember ? 'Joined ✓' : 'Join Circle'}
                      </Button>
                      <Link href={`/communities/${comm.slug}`}>
                        <Button variant="ghost" size="sm">
                          View →
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
