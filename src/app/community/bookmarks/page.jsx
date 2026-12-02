'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Bookmark } from 'lucide-react';

export default function CommunityBookmarksPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/posts?feed=bookmarked', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setPosts(d.posts || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Bookmark className="w-6 h-6 text-teal-600" />
          <span>Bookmarked Discussions</span>
        </h1>
        {loading ? (
          <LoadingSpinner text="Loading saved discussions..." />
        ) : posts.length === 0 ? (
          <Card><CardContent className="p-6 text-sm text-slate-500">No bookmarked posts yet.</CardContent></Card>
        ) : (
          <div className="space-y-3">
            {posts.map((p) => (
              <Card key={p.id}>
                <CardContent className="p-4">
                  <Link href={`/communities/${p.community?.slug}/posts/${p.id}`} className="font-bold text-slate-900 hover:text-teal-700">
                    {p.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.content}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
