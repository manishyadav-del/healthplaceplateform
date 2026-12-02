'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  Clock,
  ShieldCheck,
  Bookmark,
  Share2,
  ArrowLeft,
  BookOpen,
  Calendar,
  User,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatDate } from '@/lib/utils';

export default function ArticleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;

  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  useEffect(() => {
    async function loadArticle() {
      if (!slug) return;
      try {
        const res = await fetch(`/api/health/articles/${slug}`);
        if (!res.ok) {
          router.push('/health');
          return;
        }
        const data = await res.json();
        setArticle(data.article);
        setRelated(data.related || []);
        setIsBookmarked(data.article?.isBookmarked || false);
      } catch (err) {
        console.error('Error loading article:', err);
      } finally {
        setLoading(false);
      }
    }
    loadArticle();
  }, [slug, router]);

  const toggleBookmark = async () => {
    setBookmarkLoading(true);
    try {
      const res = await fetch(`/api/health/articles/${slug}/bookmark`, {
        method: 'POST',
      });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setIsBookmarked(data.bookmarked);
      }
    } catch (err) {
      console.error('Bookmark toggle error:', err);
    } finally {
      setBookmarkLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner text="Loading clinical article..." />
        </div>
        <Footer />
      </div>
    );
  }

  if (!article) return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Breadcrumb & Back */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <Link
              href="/health"
              className="inline-flex items-center gap-1.5 text-teal-600 hover:text-teal-700 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Health Hub
            </Link>
            <div className="flex items-center gap-2">
              <span className="bg-teal-50 text-teal-800 font-semibold px-2.5 py-0.5 rounded-full border border-teal-200">
                {article.category?.name}
              </span>
            </div>
          </div>

          {/* Article Header */}
          <header className="space-y-4">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {article.title}
            </h1>
            <p className="text-base md:text-lg text-slate-600 leading-relaxed">
              {article.excerpt}
            </p>

            {/* Verification Bar */}
            <div className="p-4 rounded-xl bg-white border border-teal-200/80 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Clinical Review: {article.reviewerName || 'Independent Medical Review Board'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Last Verified: {formatDate(article.lastReviewedAt || article.createdAt)} • {article.readTimeMinutes} min read
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant={isBookmarked ? 'primary' : 'outline'}
                  size="sm"
                  onClick={toggleBookmark}
                  loading={bookmarkLoading}
                  className="gap-1.5"
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                  {isBookmarked ? 'Saved to Bookmarks' : 'Save Article'}
                </Button>
              </div>
            </div>
          </header>

          {/* Featured Image */}
          {article.featuredImage && (
            <div className="w-full h-72 md:h-96 rounded-2xl overflow-hidden bg-slate-100 shadow-sm">
              <img
                src={article.featuredImage}
                alt={article.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Article Body */}
          <div className="bg-white rounded-2xl p-6 md:p-10 border border-slate-200 shadow-sm prose prose-slate max-w-none">
            {article.content.split('\n\n').map((paragraph, idx) => {
              if (paragraph.startsWith('### ')) {
                return (
                  <h3 key={idx} className="text-xl font-bold text-slate-900 mt-6 mb-3">
                    {paragraph.replace('### ', '')}
                  </h3>
                );
              }
              if (paragraph.startsWith('- ')) {
                const items = paragraph.split('\n').filter((l) => l.trim().length > 0);
                return (
                  <ul key={idx} className="list-disc list-inside space-y-1 my-3 text-slate-700 text-sm md:text-base leading-relaxed">
                    {items.map((it, i) => (
                      <li key={i}>{it.replace(/^- /, '')}</li>
                    ))}
                  </ul>
                );
              }
              if (paragraph.match(/^\d+\. /)) {
                const items = paragraph.split('\n').filter((l) => l.trim().length > 0);
                return (
                  <ol key={idx} className="list-decimal list-inside space-y-1 my-3 text-slate-700 text-sm md:text-base leading-relaxed">
                    {items.map((it, i) => (
                      <li key={i}>{it.replace(/^\d+\. /, '')}</li>
                    ))}
                  </ol>
                );
              }
              return (
                <p key={idx} className="text-slate-700 text-sm md:text-base leading-relaxed my-3">
                  {paragraph}
                </p>
              );
            })}
          </div>

          {/* Clinical References and Sources */}
          {article.references && (
            <div className="bg-slate-100/70 rounded-xl p-6 border border-slate-200 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-slate-500" />
                References & Peer-Reviewed Sources
              </h4>
              <div className="text-xs text-slate-600 whitespace-pre-line leading-relaxed font-mono">
                {article.references}
              </div>
            </div>
          )}

          {/* Related Articles */}
          {related.length > 0 && (
            <div className="pt-8 space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Related Clinical Articles</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {related.map((rel) => (
                  <Card key={rel.id} hover className="p-4">
                    <h4 className="text-sm font-bold text-slate-900 line-clamp-2 mb-2">
                      <Link href={`/health/articles/${rel.slug}`} className="hover:text-teal-600 transition">
                        {rel.title}
                      </Link>
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-3">{rel.excerpt}</p>
                    <Link
                      href={`/health/articles/${rel.slug}`}
                      className="text-xs font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1"
                    >
                      Read Guide →
                    </Link>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </article>
      </main>

      <Footer />
    </div>
  );
}
