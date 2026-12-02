import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/db';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';

export const metadata = {
  title: 'Health Categories | Personal Health Journey & Community Platform',
  description: 'Browse all condition categories, preventive health topics, and wellness guides.',
};

export default async function CategoriesPage() {
  const categories = await prisma.healthCategory.findMany({
    orderBy: { displayOrder: 'asc' },
    include: {
      _count: {
        select: { articles: true },
      },
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
              Taxonomy
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              Health Knowledge Categories
            </h1>
            <p className="text-slate-600 text-sm md:text-base leading-relaxed">
              Explore organized collections of evidence-based health research, clinical symptom overviews, and daily care protocols.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <Card key={cat.id} hover className="p-6 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold mb-4 border border-teal-100">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    <Link href={`/health?category=${cat.slug}`} className="hover:text-teal-600 transition">
                      {cat.name}
                    </Link>
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">
                    {cat.description}
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-500">
                    {cat._count.articles} {cat._count.articles === 1 ? 'Article' : 'Articles'}
                  </span>
                  <Link
                    href={`/health?category=${cat.slug}`}
                    className="font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                  >
                    Browse Topic →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
