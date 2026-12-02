'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import {
  MessageSquare,
  Search,
  Pin,
  Trash2,
  ExternalLink,
  Heart,
  EyeOff,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatDate } from '@/lib/utils';

export default function AdminPostsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadPosts = async () => {
    try {
      const res = await fetch('/api/posts?limit=100');
      if (res.ok) {
        const d = await res.json();
        setPosts(d.posts || []);
      }
    } catch (err) {
      console.error('Posts load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleDeletePost = async (id) => {
    if (!confirm('Are you sure you want to permanently delete this post as a moderator?')) return;
    setError('');
    setMessage('');
    try {
      const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to remove post');
      setMessage('Post removed and recorded in moderation audit trail.');
      setTimeout(() => setMessage(''), 3000);
      loadPosts();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredPosts = posts.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      p.community?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Community Posts & Discussions Moderation
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Supervise discussions across all health circles, remove inappropriate advice, and monitor community engagement.
          </p>
        </div>

        {message && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search discussions by keyword, circle, or title..."
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        {loading ? (
          <LoadingSpinner text="Retrieving community posts..." />
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Discussion Title</th>
                    <th className="px-6 py-3">Circle</th>
                    <th className="px-6 py-3">Author</th>
                    <th className="px-6 py-3">Engagement</th>
                    <th className="px-6 py-3">Posted</th>
                    <th className="px-6 py-3 text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPosts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3.5 max-w-sm">
                        <Link
                          href={`/communities/${p.community?.slug || ''}/posts/${p.id}`}
                          className="font-bold text-slate-900 hover:text-teal-600 truncate block"
                        >
                          {p.title}
                        </Link>
                        <p className="text-slate-500 truncate mt-0.5">{p.content}</p>
                      </td>

                      <td className="px-6 py-3.5">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                          {p.community?.name}
                        </span>
                      </td>

                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-1.5">
                          {p.isAnonymous ? (
                            <span className="flex items-center gap-1 text-slate-500 italic">
                              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                              Anonymous
                            </span>
                          ) : (
                            <span className="font-semibold text-slate-800">{p.author?.name}</span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-3.5 text-slate-600">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5 text-rose-500" />
                            {p.reactionsCount || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                            {p._count?.comments || 0}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-3.5 text-slate-500">{formatDate(p.createdAt)}</td>

                      <td className="px-6 py-3.5 text-right space-x-2">
                        <Link
                          href={`/communities/${p.community?.slug || ''}/posts/${p.id}`}
                          target="_blank"
                          className="text-slate-400 hover:text-teal-600 inline-block p-1"
                          title="Open post"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => handleDeletePost(p.id)}
                          className="text-slate-400 hover:text-rose-600 inline-block p-1"
                          title="Delete post"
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
      </div>
    </AdminLayout>
  );
}
