'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Activity,
  Pill,
  Calendar,
  BookMarked,
  Clock,
  Target,
  FileText,
  Bookmark,
  Users,
  Bell,
  Settings,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ChevronRight,
  HeartPulse,
  HelpCircle,
  Droplets,
  Moon,
  Apple,
  FileSpreadsheet,
  Compass,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';

export function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          router.push('/login');
          return;
        }
        const data = await res.json();
        if (!data.user) {
          router.push('/login');
          return;
        }
        setUser(data.user);
      } catch (err) {
        router.push('/login');
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const navItems = [
    { href: '/dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
    { href: '/dashboard/health-journey', label: 'My Health Journey', icon: Compass },
    { href: '/dashboard/measurements', label: 'Health Measurements', icon: HeartPulse },
    { href: '/dashboard/nutrition', label: 'Nutrition Tracking', icon: Apple },
    { href: '/dashboard/water', label: 'Water Intake', icon: Droplets },
    { href: '/dashboard/sleep', label: 'Sleep Monitoring', icon: Moon },
    { href: '/dashboard/symptoms', label: 'Symptom Tracker', icon: Activity },
    { href: '/dashboard/medicines', label: 'Medicines & Doses', icon: Pill },
    { href: '/dashboard/appointments', label: 'Appointments', icon: Calendar },
    { href: '/dashboard/timeline', label: 'Unified Timeline', icon: Clock },
    { href: '/dashboard/journal', label: 'Health Journal', icon: BookMarked },
    { href: '/dashboard/documents', label: 'Document Vault', icon: FileText },
    { href: '/dashboard/reports', label: 'Health Reports', icon: FileSpreadsheet },
    { href: '/dashboard/goals', label: 'Goals & Badges', icon: Target },
    { href: '/dashboard/quizzes', label: 'Health Quizzes', icon: HelpCircle },
    { href: '/dashboard/communities', label: 'My Communities', icon: Users },
    { href: '/dashboard/bookmarks', label: 'Saved Articles', icon: Bookmark },
    { href: '/dashboard/notifications', label: 'Notifications', icon: Bell, badge: user?.unreadNotifications },
    { href: '/dashboard/profile', label: 'Health Profile', icon: User },
    { href: '/dashboard/settings', label: 'Settings', icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <HeartPulse className="w-10 h-10 text-teal-600 animate-pulse" />
          <p className="text-sm font-medium text-slate-600">Loading your private health vault...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 h-16 bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <Link href="/dashboard" className="font-bold text-slate-900 text-base">
            Health<span className="text-teal-600">Journey</span>
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/notifications" className="relative p-1.5 text-slate-600">
            <Bell className="w-5 h-5" />
            {user?.unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
            )}
          </Link>
          <Avatar src={user?.avatar} name={user?.name} size="sm" />
        </div>
      </div>

      {/* Sidebar for Desktop */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200/90 flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          {/* Platform brand Header */}
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold shadow-sm">
                <Activity className="w-4 h-4" />
              </div>
              <span className="font-bold text-slate-900 text-base tracking-tight">
                Health<span className="text-teal-600">Journey</span>
              </span>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
            <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Health Navigation
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-teal-600' : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                    <span>{item.label}</span>
                  </div>
                  {item.badge > 0 && (
                    <span className="px-1.5 py-0.5 text-xs font-bold rounded-full bg-teal-600 text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* Admin shortcut if role permits */}
            {['ADMIN', 'CONTENT_ADMIN', 'MODERATOR'].includes(user?.role) && (
              <div className="pt-4 mt-4 border-t border-slate-100">
                <div className="px-3 pb-2 text-[11px] font-semibold text-teal-600 uppercase tracking-wider">
                  Administration
                </div>
                <Link
                  href="/admin"
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-teal-700 bg-teal-50/60 hover:bg-teal-50"
                >
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>Admin Dashboard</span>
                </Link>
              </div>
            )}
          </nav>

          {/* User profile bar at bottom */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <Link href="/dashboard/profile" className="flex items-center gap-3 min-w-0">
                <Avatar src={user?.avatar} name={user?.name} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{user?.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                </div>
              </Link>
              <button
                onClick={handleLogout}
                title="Log Out"
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
