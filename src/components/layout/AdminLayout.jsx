'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Users,
  FileCheck,
  Flag,
  History,
  Settings,
  ArrowLeft,
  LayoutDashboard,
  Layers,
  MessageSquare,
  Activity,
  Stethoscope,
  ExternalLink,
  Pill,
  CalendarDays,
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

  const navGroups = [
    {
      title: 'Overview',
      items: [
        { href: '/admin', label: 'Analytics & Control', icon: LayoutDashboard },
      ],
    },
    {
      title: 'Navbar Content Controls',
      items: [
        { href: '/admin/communities', label: 'Communities', icon: Layers, role: ['ADMIN', 'MODERATOR'] },
        { href: '/admin/events', label: 'Events', icon: CalendarDays, role: ['ADMIN', 'MODERATOR'] },
        { href: '/admin/posts', label: 'Community Posts', icon: MessageSquare, role: ['ADMIN', 'MODERATOR'] },
        { href: '/admin/conditions', label: 'Conditions', icon: Stethoscope, role: ['ADMIN', 'CONTENT_ADMIN'] },
        { href: '/admin/articles', label: 'Blog & Resources', icon: FileCheck, role: ['ADMIN', 'CONTENT_ADMIN'] },
        { href: '/treatments', label: 'Treatments Page', icon: Pill },
      ],
    },
    {
      title: 'Safety & System',
      items: [
        { href: '/admin/users', label: 'User Management', icon: Users, role: ['ADMIN'] },
        { href: '/admin/reports', label: 'Reports Queue', icon: Flag, role: ['ADMIN', 'MODERATOR'] },
        { href: '/admin/moderation', label: 'Audit & Moderation', icon: History, role: ['ADMIN'] },
        { href: '/admin/monitoring', label: 'System Monitoring', icon: Activity, role: ['ADMIN'] },
        { href: '/admin/settings', label: 'System Settings', icon: Settings, role: ['ADMIN'] },
      ],
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fbfaf6] flex items-center justify-center text-[#718078] text-sm">
        Checking administration credentials...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fbfaf6] text-[#18372f] flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-[#e5ece7] flex flex-col shrink-0">
        {/* Brand Header */}
        <div className="px-5 h-[72px] border-b border-[#e5ece7] flex items-center justify-between gap-2">
          <Link href="/admin" className="inline-flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-7 h-7 bg-[#176b53] text-white rounded-[8px_8px_8px_3px] text-lg font-bold leading-none">
              +
            </span>
            <span className="font-extrabold text-[#18372f] text-base tracking-tight">
              healthhub <span className="text-[#176b53] font-semibold text-xs">Admin</span>
            </span>
          </Link>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#e5eee6] text-[#176b53]">
            {user?.role}
          </span>
        </div>

        {/* Grouped Navigation */}
        <nav aria-label="Admin navigation" className="flex-1 p-3 space-y-5 overflow-y-auto">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(
              (item) => !item.role || item.role.includes(user?.role)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                <p className="px-3 text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#718078] mb-1.5">
                  {group.title}
                </p>
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-[7px] text-[13px] font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#e5eee6] text-[#176b53]'
                          : 'text-[#64766d] hover:text-[#18372f] hover:bg-[#f7f9f7]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer Links */}
        <div className="p-4 border-t border-[#e5ece7] space-y-2.5 bg-[#f7f9f7]">
          <Link
            href="/"
            className="flex items-center justify-between text-xs font-semibold text-[#176b53] hover:underline"
          >
            <span>View Public Homepage</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-xs font-medium text-[#718078] hover:text-[#18372f] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to User Dashboard</span>
          </Link>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-6 md:p-10">{children}</main>
    </div>
  );
}
