'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Search, BookOpen, Clock, ShieldCheck, Bookmark, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';

function HealthHubContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || '';

  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch('/api/health/categories');
        if (res.ok) {
          const d = await res.json();
          setCategories(d.categories || []);
        }
      } catch (err) {
        console.error('Error fetching categories:', err);
      }
    }
    fetchCategories();
  }, []);

  useEffect(() => {
    async function fetchArticles() {
      setLoading(true);
      try {
        let url = '/api/health/articles?limit=24';
        if (selectedCategory) url += `&category=${encodeURIComponent(selectedCategory)}`;
        if (searchQuery.trim()) url += `&q=${encodeURIComponent(searchQuery.trim())}`;

        const res = await fetch(url);
        if (res.ok) {
          const d = await res.json();
          setArticles(d.articles || []);
        }
      } catch (err) {
        console.error('Error fetching articles:', err);
      } finally {
        setLoading(false);
      }
    }

    const timer = setTimeout(() => {
      fetchArticles();
    }, 250);

    return () => clearTimeout(timer);
  }, [selectedCategory, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="max-w-3xl space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
          Pillar 1: Learn
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
          Verified Health Knowledge Library
        </h1>
        <p className="text-sm md:text-base text-slate-600 leading-relaxed">
          Explore evidence-based guides reviewed by board-certified physicians and clinical specialists. No pseudoscience or miracle claims.
        </p>
      </div>

      {/* Search & Category Filter Controls */}
      <div className="space-y-4">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conditions, symptoms, biomarkers (e.g. gut, sleep, blood pressure)..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
              selectedCategory === ''
                ? 'bg-teal-600 text-white font-semibold'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Topics
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                selectedCategory === cat.slug
                  ? 'bg-teal-600 text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.name} ({cat._count?.articles || 0})
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      {loading ? (
        <LoadingSpinner text="Searching clinical articles..." />
      ) : articles.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No health articles match your criteria"
          description="Try broadening your search term or selecting 'All Topics'."
          actionLabel="Reset Filters"
          onAction={() => {
            setSelectedCategory('');
            setSearchQuery('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => (
            <Card key={article.id} hover className="flex flex-col overflow-hidden">
              {article.featuredImage && (
                <div className="h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={article.featuredImage}
                    alt={article.title}
                    className="w-full h-full object-cover transition duration-300 hover:scale-105"
                  />
                </div>
              )}
              <CardContent className="flex-1 flex flex-col p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                    {article.category?.name}
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {article.readTimeMinutes} min
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-2 hover:text-teal-600 transition">
                  <Link href={`/health/articles/${article.slug}`}>{article.title}</Link>
                </h3>

                <p className="mt-2 text-xs text-slate-500 line-clamp-3 leading-relaxed flex-1">
                  {article.excerpt}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                    <span className="truncate">Reviewed: {article.reviewerName || 'Clinical Board'}</span>
                  </div>
                  <Link
                    href={`/health/articles/${article.slug}`}
                    className="font-medium text-teal-600 hover:text-teal-700 flex items-center gap-1 flex-shrink-0"
                  >
                    Read Article →
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HealthHubPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 py-10 md:py-16">
        <Suspense fallback={<LoadingSpinner text="Loading health hub..." />}>
          <HealthHubContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
