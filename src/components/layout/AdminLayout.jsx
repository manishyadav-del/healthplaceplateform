'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Users,
  FileCheck,
  Flag,
  History,
  Settings,
  ArrowLeft,
  LayoutDashboard,
  Shield,
  Layers,
  MessageSquare,
  Activity,
  Bot,
} from 'lucide-react';

export function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkRole() {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.push('/login');
          return;
        }
        const data = await res.json();
        if (!data.user || !['ADMIN', 'CONTENT_ADMIN', 'MODERATOR'].includes(data.user.role)) {
          router.push('/dashboard');
          return;
        }
        setUser(data.user);
      } catch {
        router.push('/dashboard');
      } finally {
        setLoading(false);
      }
    }
    checkRole();
  }, [router]);

  const adminNav = [
    { href: '/admin', label: 'Analytics & Overview', icon: LayoutDashboard },
    { href: '/admin/users', label: 'User Management', icon: Users, role: ['ADMIN'] },
    { href: '/admin/articles', label: 'Health Articles', icon: FileCheck, role: ['ADMIN', 'CONTENT_ADMIN'] },
    { href: '/admin/communities', label: 'Communities', icon: Layers, role: ['ADMIN', 'MODERATOR'] },
    { href: '/admin/posts', label: 'Community Posts', icon: MessageSquare, role: ['ADMIN', 'MODERATOR'] },
    { href: '/admin/reports', label: 'Reports Queue', icon: Flag, role: ['ADMIN', 'MODERATOR'] },
    { href: '/admin/moderation', label: 'Audit & Moderation', icon: History, role: ['ADMIN'] },
    { href: '/admin/monitoring', label: 'System Monitoring', icon: Activity, role: ['ADMIN'] },
    { href: '/admin/ai-review', label: 'AI Safety & Review', icon: Bot, role: ['ADMIN'] },
    { href: '/admin/settings', label: 'System Settings', icon: Settings, role: ['ADMIN'] },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-300">
        Checking administration credentials...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-slate-900 text-slate-200 border-r border-slate-800 flex flex-col">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-teal-400" />
            <span className="font-bold text-white text-base">Admin Portal</span>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
            {user?.role}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {adminNav
            .filter((item) => !item.role || item.role.includes(user?.role))
            .map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to User Dashboard</span>
          </Link>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-6 md:p-10">{children}</main>
    </div>
  );
}
