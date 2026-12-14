'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import {
  Users,
  FileCheck,
  Layers,
  MessageSquare,
  Flag,
  Stethoscope,
  Pill,
  BookOpen,
  LayoutDashboard,
  ArrowUpRight,
} from 'lucide-react';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatDate } from '@/lib/utils';

export default function AdminOverviewPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const res = await fetch('/api/admin/analytics');
        if (res.ok) {
          const d = await res.json();
          setAnalytics(d.analytics);
        }
      } catch (err) {
        console.error('Analytics load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <AdminLayout>
        <LoadingSpinner text="Retrieving platform metrics..." />
      </AdminLayout>
    );
  }

  const navbarControls = [
    {
      navLabel: 'Community',
      description: 'Create topic communities, manage memberships, and moderate discussions.',
      manageHref: '/admin/communities',
      manageLabel: 'Manage Communities',
      liveHref: '/communities',
      icon: Layers,
    },
    {
      navLabel: 'Conditions',
      description: 'Add, edit, or remove conditions in the public Conditions directory.',
      manageHref: '/admin/conditions',
      manageLabel: 'Manage Conditions',
      liveHref: '/conditions',
      icon: Stethoscope,
    },
    {
      navLabel: 'Treatments',
      description: 'Review the public Treatments directory and user medication module.',
      manageHref: '/treatments',
      manageLabel: 'Open Treatments Page',
      liveHref: '/treatments',
      icon: Pill,
    },
    {
      navLabel: 'Health resources',
      description: 'Organize health categories and educational library guides.',
      manageHref: '/admin/articles',
      manageLabel: 'Manage Resources',
      liveHref: '/health/categories',
      icon: BookOpen,
    },
    {
      navLabel: 'My Health',
      description: 'Open the authenticated member Health Journey & tracking workspace.',
      manageHref: '/dashboard',
      manageLabel: 'Open My Health',
      liveHref: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      navLabel: 'Blog',
      description: 'Publish, edit, or unpublish articles shown on the Blog & homepage.',
      manageHref: '/admin/articles',
      manageLabel: 'Manage Blog Articles',
      liveHref: '/health',
      icon: FileCheck,
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8 max-w-6xl">
        {/* Header */}
        <div className="space-y-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#176b53]">
            PLATFORM ADMINISTRATION
          </p>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#18372f] tracking-tight">
            Admin Control Center
          </h1>
          <p className="text-sm text-[#718078]">
            Manage every section in the HealthHub navigation bar, review reports, and oversee platform health.
          </p>
        </div>

        {/* 5 Top Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white border border-[#e5ece7] rounded-[10px] p-4">
            <span className="text-[11px] font-semibold text-[#718078] uppercase">Total Users</span>
            <p className="text-2xl font-extrabold text-[#18372f] mt-1">
              {analytics?.totalUsers || 0}
            </p>
            <p className="text-[11px] text-[#176b53] font-medium mt-0.5">Private accounts</p>
          </div>

          <div className="bg-white border border-[#e5ece7] rounded-[10px] p-4">
            <span className="text-[11px] font-semibold text-[#718078] uppercase">Blog Articles</span>
            <p className="text-2xl font-extrabold text-[#18372f] mt-1">
              {analytics?.totalArticles || 0}
            </p>
            <p className="text-[11px] text-[#176b53] font-medium mt-0.5">Published guides</p>
          </div>

          <div className="bg-white border border-[#e5ece7] rounded-[10px] p-4">
            <span className="text-[11px] font-semibold text-[#718078] uppercase">Communities</span>
            <p className="text-2xl font-extrabold text-[#18372f] mt-1">
              {analytics?.totalCommunities || 0}
            </p>
            <p className="text-[11px] text-[#176b53] font-medium mt-0.5">Topic groups</p>
          </div>

          <div className="bg-white border border-[#e5ece7] rounded-[10px] p-4">
            <span className="text-[11px] font-semibold text-[#718078] uppercase">Discussions</span>
            <p className="text-2xl font-extrabold text-[#18372f] mt-1">
              {analytics?.totalPosts || 0}
            </p>
            <p className="text-[11px] text-[#718078] mt-0.5">Community posts</p>
          </div>

          <div
            className={`border rounded-[10px] p-4 ${
              analytics?.pendingReports > 0
                ? 'bg-red-50/70 border-[#D9534F]/40'
                : 'bg-white border-[#e5ece7]'
            }`}
          >
            <span className="text-[11px] font-semibold text-[#718078] uppercase">Pending Reports</span>
            <p
              className={`text-2xl font-extrabold mt-1 ${
                analytics?.pendingReports > 0 ? 'text-[#D9534F]' : 'text-[#18372f]'
              }`}
            >
              {analytics?.pendingReports || 0}
            </p>
            <Link href="/admin/reports" className="text-[11px] font-semibold text-[#176b53] hover:underline mt-0.5 block">
              Review queue &rarr;
            </Link>
          </div>
        </div>

        {/* Navbar Sections Control Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#18372f]">
              Navbar Sections Control
            </h2>
            <span className="text-xs text-[#718078]">
              Quick access to every section in the top navigation bar
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {navbarControls.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.navLabel}
                  className="bg-white border border-[#e5ece7] rounded-[10px] p-5 flex flex-col justify-between gap-4 hover:border-[#a9cbb5] transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="w-9 h-9 rounded-[8px] bg-[#e5eee6] text-[#176b53] flex items-center justify-center">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <Link
                        href={item.liveHref}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#718078] hover:text-[#176b53]"
                      >
                        Live page
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </Link>
                    </div>
                    <h3 className="text-sm font-bold text-[#18372f]">{item.navLabel}</h3>
                    <p className="text-xs text-[#718078] leading-relaxed">{item.description}</p>
                  </div>

                  <Link
                    href={item.manageHref}
                    className="inline-flex items-center justify-center px-3.5 py-2 rounded-[7px] bg-[#176b53] hover:bg-[#124b3b] text-white text-xs font-bold transition-colors"
                  >
                    {item.manageLabel}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Moderation & Admin Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[7px] border border-[#e5ece7] bg-white text-xs font-semibold text-[#18372f] hover:border-[#176b53]"
          >
            <Users className="w-4 h-4 text-[#176b53]" />
            Manage Users
          </Link>
          <Link
            href="/admin/posts"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[7px] border border-[#e5ece7] bg-white text-xs font-semibold text-[#18372f] hover:border-[#176b53]"
          >
            <MessageSquare className="w-4 h-4 text-[#176b53]" />
            Manage Posts
          </Link>
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[7px] border border-[#e5ece7] bg-white text-xs font-semibold text-[#18372f] hover:border-[#176b53]"
          >
            <Flag className="w-4 h-4 text-[#D9534F]" />
            Reports Queue
          </Link>
        </div>

        {/* Recent Registrations Table */}
        <div className="bg-white border border-[#e5ece7] rounded-[11px] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e5ece7] flex items-center justify-between">
            <h2 className="text-base font-bold text-[#18372f]">Recent Registered Users</h2>
            <Link href="/admin/users" className="text-xs font-semibold text-[#176b53] hover:underline">
              View all users &rarr;
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f7f9f7] border-b border-[#e5ece7] text-[#718078] uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Registered</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f5f2]">
                {analytics?.recentUsers?.map((u) => (
                  <tr key={u.id} className="hover:bg-[#fbfaf6]">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-[#18372f]">{u.name}</p>
                      <p className="text-[#718078]">{u.email}</p>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#f7f9f7] border border-[#e5ece7] text-[#18372f]">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          u.status === 'ACTIVE'
                            ? 'bg-[#e5eee6] text-[#176b53]'
                            : 'bg-red-50 text-[#D9534F]'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[#718078]">{formatDate(u.createdAt)}</td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        href="/admin/users"
                        className="text-[#176b53] hover:underline font-semibold"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
