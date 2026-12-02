'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Activity,
  Heart,
  BookOpen,
  Users,
  ShieldCheck,
  ArrowRight,
  Lock,
  Calendar,
  Pill,
  Sparkles,
  CheckCircle2,
  Search,
  MessageSquare,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [articles, setArticles] = useState([]);
  const [communities, setCommunities] = useState([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [catRes, artRes, commRes] = await Promise.all([
          fetch('/api/health/categories'),
          fetch('/api/health/articles?limit=3'),
          fetch('/api/communities'),
        ]);

        if (catRes.ok) {
          const d = await catRes.json();
          setCategories(d.categories || []);
        }
        if (artRes.ok) {
          const d = await artRes.json();
          setArticles(d.articles || []);
        }
        if (commRes.ok) {
          const d = await commRes.json();
          setCommunities((d.communities || []).slice(0, 3));
        }
      } catch (err) {
        console.error('Home data load error:', err);
      }
    }
    loadData();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/70 via-white to-slate-50 pt-16 pb-20 md:pt-24 md:pb-28 border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-teal-100/80 text-teal-800 border border-teal-200">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>Evidence-Informed Healthcare Ecosystem</span>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              Take control of your health journey, <span className="text-teal-600">privately</span> & together.
            </h1>

            <p className="text-lg md:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto">
              A modern healthcare platform designed around four foundational principles: Learn verified medical facts, privately track your symptoms and appointments, connect with peer communities, and achieve sustainable well-being.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/register" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto gap-2 text-base px-8">
                  Start Your Private Journey
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/health" className="w-full sm:w-auto">
                <Button variant="outline" size="lg" className="w-full sm:w-auto text-base">
                  Explore Health Knowledge
                </Button>
              </Link>
            </div>

            {/* Quick feature pill row */}
            <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-medium">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-teal-600" />
                <span>100% Private Health Vault</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Medically Reviewed Articles</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                <span>Supportive Topic Communities</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The 4 Core Principles: Learn -> Track -> Connect -> Improve */}
      <section className="py-16 md:py-24 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-teal-600 mb-2">
              Our Core Philosophy
            </h2>
            <p className="text-3xl font-bold text-slate-900 tracking-tight">
              Four Pillars of Patient Empowerment
            </p>
            <p className="text-slate-500 mt-2 text-sm">
              Every feature is built to transform fragmented health information into an organized, supportive daily habit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* 1. Learn */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-teal-300 transition group">
              <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold mb-5 group-hover:bg-teal-600 group-hover:text-white transition">
                <BookOpen className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-teal-600 uppercase">Step 1</span>
              <h3 className="text-lg font-bold text-slate-900 mt-1 mb-2">Learn</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Access verified medical articles, clinical condition overviews, symptom education, and medication guides authored and reviewed by certified practitioners.
              </p>
            </div>

            {/* 2. Track */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-blue-300 transition group">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold mb-5 group-hover:bg-blue-600 group-hover:text-white transition">
                <Activity className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-blue-600 uppercase">Step 2</span>
              <h3 className="text-lg font-bold text-slate-900 mt-1 mb-2">Track</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Privately record symptoms, log medications and side effects, organize clinical appointments, and write daily wellness reflections in an encrypted personal vault.
              </p>
            </div>

            {/* 3. Connect */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-emerald-300 transition group">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold mb-5 group-hover:bg-emerald-600 group-hover:text-white transition">
                <Users className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-emerald-600 uppercase">Step 3</span>
              <h3 className="text-lg font-bold text-slate-900 mt-1 mb-2">Connect</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Join topic-based health circles. Exchange recovery strategies, ask health questions, or post anonymously without ever exposing your private medical records.
              </p>
            </div>

            {/* 4. Improve */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-amber-300 transition group">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold mb-5 group-hover:bg-amber-600 group-hover:text-white transition">
                <Sparkles className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-amber-600 uppercase">Step 4</span>
              <h3 className="text-lg font-bold text-slate-900 mt-1 mb-2">Improve</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Set personalized wellness milestones (hydration, sleep hygiene, zone 2 cardio), complete daily wellness activities, and earn motivational progress badges.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Verified Articles */}
      <section className="py-16 md:py-24 bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
                Verified Health Library
              </span>
              <h2 className="text-3xl font-bold text-slate-900 tracking-tight mt-1">
                Evidence-Based Health Knowledge
              </h2>
            </div>
            <Link href="/health">
              <Button variant="outline" size="sm" className="gap-1.5">
                Browse All Articles
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {articles.map((article) => (
              <Card key={article.id} hover className="flex flex-col overflow-hidden">
                {article.featuredImage && (
                  <div className="h-44 w-full overflow-hidden bg-slate-100">
                    <img
                      src={article.featuredImage}
                      alt={article.title}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </div>
                )}
                <CardContent className="flex-1 flex flex-col p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                      {article.category?.name}
                    </span>
                    <span className="text-xs text-slate-400">
                      {article.readTimeMinutes} min read
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-2 hover:text-teal-600 transition">
                    <Link href={`/health/articles/${article.slug}`}>{article.title}</Link>
                  </h3>
                  <p className="mt-2 text-xs text-slate-500 line-clamp-3 leading-relaxed flex-1">
                    {article.excerpt}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate">Reviewed by {article.reviewerName || 'Clinical Board'}</span>
                    <Link
                      href={`/health/articles/${article.slug}`}
                      className="font-medium text-teal-600 hover:text-teal-700 flex items-center gap-1"
                    >
                      Read →
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Communities */}
      <section className="py-16 md:py-24 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
                Peer Support
              </span>
              <h2 className="text-3xl font-bold text-slate-900 tracking-tight mt-1">
                Active Health Circles
              </h2>
            </div>
            <Link href="/communities">
              <Button variant="outline" size="sm" className="gap-1.5">
                Explore All Communities
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {communities.map((comm) => (
              <Card key={comm.id} hover className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {comm.category}
                    </span>
                    <span className="text-xs text-slate-400">
                      {comm._count?.members || 0} members
                    </span>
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
                  <span className="text-xs text-slate-500">
                    {comm._count?.posts || 0} discussions
                  </span>
                  <Link href={`/communities/${comm.slug}`}>
                    <Button variant="primary" size="sm">
                      View Circle
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Security & Privacy Banner */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-500/20 text-teal-400 border border-teal-500/30">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            Privacy-First Architecture by Design
          </h2>
          <p className="text-slate-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            Your personal symptoms, medicines, appointments, and medical documents are saved with strict isolated ownership. We never publish, advertise, or expose private health records.
          </p>
          <div className="pt-4">
            <Link href="/register">
              <Button size="lg" className="bg-teal-500 hover:bg-teal-400 text-slate-900 font-bold px-8">
                Create Your Free Isolated Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
