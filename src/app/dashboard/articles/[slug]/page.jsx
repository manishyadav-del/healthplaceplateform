'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import { ArrowLeft, Bookmark, ShieldCheck, Calendar } from 'lucide-react';

export default function DashboardArticleDetailPage() {
  const { slug } = useParams();
  const { addToast } = useToast();
  const [article, setArticle] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/health/articles/${slug}`, { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Article not found');
        setArticle(d.article);
        setBookmarked(!!d.isBookmarked);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  async function toggleBookmark() {
    const res = await fetch(`/api/health/articles/${slug}/bookmark`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      setBookmarked(!!d.bookmarked);
      addToast(d.bookmarked ? 'Article saved to bookmarks' : 'Removed from bookmarks');
    }
  }

  return (
    <DashboardLayout>
      {loading ? (
        <PageSkeleton />
      ) : error || !article ? (
        <ErrorState message={error} />
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/dashboard/articles"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#124B35] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Health Articles
            </Link>
            <Button size="sm" variant={bookmarked ? 'primary' : 'outline'} onClick={toggleBookmark}>
              <Bookmark className="w-3.5 h-3.5" /> {bookmarked ? 'Saved' : 'Save Article'}
            </Button>
          </div>

          <Card>
            <CardContent className="p-6 md:p-8 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">{article.category?.name}</Badge>
                <span className="text-xs text-[#718078] inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1D7650]" />
                  {article.reviewerName || 'Clinically Reviewed'}
                </span>
                {article.lastReviewedAt && (
                  <span className="text-xs text-[#718078] inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Reviewed {new Date(article.lastReviewedAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              <h1 className="text-2xl md:text-3xl font-bold text-[#17251E]">{article.title}</h1>
              <p className="text-sm text-[#718078] font-medium">{article.excerpt}</p>

              <div className="pt-4 border-t border-[#E5ECE7] text-sm text-[#17251E] leading-relaxed whitespace-pre-wrap">
                {article.content}
              </div>

              {article.references && (
                <div className="pt-4 border-t border-[#E5ECE7] space-y-1">
                  <h2 className="text-xs font-bold uppercase text-[#718078]">Source References</h2>
                  <p className="text-xs text-[#718078] whitespace-pre-wrap">{article.references}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}
