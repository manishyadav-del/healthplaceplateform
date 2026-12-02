'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { InputField, SelectField } from '@/components/ui/Input';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { BookOpen, Clock, ShieldCheck, ArrowRight } from 'lucide-react';

export default function DashboardArticlesPage() {
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [categorySlug, setCategorySlug] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (categorySlug !== 'ALL') params.set('category', categorySlug);
      const [artRes, catRes] = await Promise.all([
        fetch(`/api/health/articles?${params.toString()}`, { cache: 'no-store' }),
        fetch('/api/health/categories', { cache: 'no-store' }),
      ]);
      if (artRes.ok) {
        const d = await artRes.json();
        setArticles(d.articles || []);
      }
      if (catRes.ok) {
        const c = await catRes.json();
        setCategories(c.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, categorySlug]);

  useEffect(() => {
    const t = setTimeout(loadArticles, 200);
    return () => clearTimeout(t);
  }, [loadArticles]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#17251E] flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-[#124B35]" />
              <span>Health Education Library</span>
            </h1>
            <p className="text-sm text-[#718078] mt-0.5">
              Clinically reviewed educational guides. Distinct from peer community discussions.
            </p>
          </div>
          <Link href="/dashboard/bookmarks" className="text-xs font-semibold text-[#1D7650] hover:underline">
            View Saved Articles →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <InputField
              placeholder="Search articles by condition, symptom, nutrition, or wellness topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <SelectField value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)}>
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </SelectField>
        </div>

        {loading ? (
          <PageSkeleton />
        ) : articles.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No articles found"
            description="Try a different search term or category filter."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {articles.map((art) => (
              <Card key={art.id} hover className="flex flex-col justify-between">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="primary">{art.category?.name || 'Health Guide'}</Badge>
                    <span className="text-[11px] text-[#718078] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {art.readTimeMinutes} min
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#17251E] line-clamp-2">{art.title}</h2>
                  <p className="text-xs text-[#718078] line-clamp-3">{art.excerpt}</p>
                  <div className="pt-2 border-t border-[#E5ECE7] flex items-center justify-between text-[11px] text-[#718078]">
                    <span className="inline-flex items-center gap-1 text-[#1D7650] font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {art.reviewerName || 'Editorial Reviewed'}
                    </span>
                    <Link
                      href={`/dashboard/articles/${art.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#124B35] hover:underline"
                    >
                      Read <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
