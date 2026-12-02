'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import {
  Users,
  FileCheck,
  Layers,
  MessageSquare,
  Flag,
  ArrowRight,
  ShieldAlert,
  Activity,
  CheckCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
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

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Platform Administration & Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time oversight over registered patients, published clinical guides, topic circles, and content safety.
          </p>
        </div>

        {/* 5 Top Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Users</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {analytics?.totalUsers || 0}
            </p>
            <p className="text-[11px] text-teal-600 font-medium mt-0.5">Isolated vaults</p>
          </Card>

          <Card className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Verified Articles</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {analytics?.totalArticles || 0}
            </p>
            <p className="text-[11px] text-blue-600 font-medium mt-0.5">Clinically reviewed</p>
          </Card>

          <Card className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Health Circles</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {analytics?.totalCommunities || 0}
            </p>
            <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Topic communities</p>
          </Card>

          <Card className="p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Discussions</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {analytics?.totalPosts || 0}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Peer posts & queries</p>
          </Card>

          <Card className={`p-4 ${analytics?.pendingReports > 0 ? 'bg-rose-50/60 border-rose-200' : ''}`}>
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Pending Reports</span>
            <p className={`text-2xl font-bold mt-1 ${analytics?.pendingReports > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {analytics?.pendingReports || 0}
            </p>
            <Link href="/admin/reports" className="text-[11px] font-semibold text-rose-600 hover:underline mt-0.5 block">
              Review queue →
            </Link>
          </Card>
        </div>

        {/* Quick Actions Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/users">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Users className="w-4 h-4" />
              Manage User Accounts
            </Button>
          </Link>
          <Link href="/admin/articles">
            <Button variant="outline" size="sm" className="gap-1.5">
              <FileCheck className="w-4 h-4" />
              Publish Health Article
            </Button>
          </Link>
          <Link href="/admin/reports">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Flag className="w-4 h-4 text-rose-500" />
              Moderation Reports Queue
            </Button>
          </Link>
        </div>

        {/* Recent Registrations Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Registered Users</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Registered</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics?.recentUsers?.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          u.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        href="/admin/users"
                        className="text-teal-600 hover:text-teal-700 font-semibold"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
