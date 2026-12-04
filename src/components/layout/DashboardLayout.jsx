'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Compass,
  Activity,
  Heart,
  Leaf,
  HeartPulse,
  Apple,
  Droplets,
  Moon,
  Pill,
  Calendar,
  BookMarked,
  FileText,
  BookOpen,
  Users,
  MessageSquare,
  Target,
  FileSpreadsheet,
  Settings,
  Bell,
  Search,
  ChevronDown,
  ChevronRight,
  LogOut,
  User,
  Menu,
  X,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';

const TRACKING_CHILDREN = [
  { href: '/dashboard/measurements', label: 'Measurements', icon: HeartPulse },
  { href: '/dashboard/nutrition', label: 'Nutrition', icon: Apple },
  { href: '/dashboard/hydration', label: 'Hydration', alias: '/dashboard/water', icon: Droplets },
  { href: '/dashboard/sleep', label: 'Sleep', icon: Moon },
  { href: '/dashboard/symptoms', label: 'Symptoms', icon: Activity },
];

export function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(true);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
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
      } catch {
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

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/dashboard/articles?q=${encodeURIComponent(q)}`);
    setSearchQuery('');
  };

  const isTrackingActive = TRACKING_CHILDREN.some(
    (c) => pathname === c.href || (c.alias && pathname === c.alias)
  );

  const navTop = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/dashboard/health-journey', label: 'My Health Journey', icon: Compass },
  ];

  const navBottom = [
    { href: '/dashboard/medications', alias: '/dashboard/medicines', label: 'Medications', icon: Pill },
    { href: '/dashboard/appointments', label: 'Appointments', icon: Calendar },
    { href: '/dashboard/journal', label: 'Journal', icon: BookMarked },
    { href: '/dashboard/documents', label: 'Documents', icon: FileText },
    { href: '/dashboard/articles', label: 'Health Articles', icon: BookOpen },
    { href: '/dashboard/communities', label: 'Communities', icon: Users },
    { href: '/dashboard/messages', label: 'Messages', icon: MessageSquare },
    { href: '/dashboard/goals', label: 'Goals & Reminders', icon: Target },
    { href: '/dashboard/reports', label: 'Reports & Exports', icon: FileSpreadsheet },
    { href: '/dashboard/settings', label: 'Settings', icon: Settings },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F9F7] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <HeartPulse className="w-10 h-10 text-[#124B35] animate-pulse" />
          <p className="text-sm font-medium text-[#718078]">Loading your private health vault...</p>
        </div>
      </div>
    );
  }

  const renderNavLink = (item) => {
    const Icon = item.icon;
    const isActive =
      pathname === item.href ||
      (item.alias && pathname === item.alias) ||
      (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setSidebarOpen(false)}
        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-[#E8F5E9] text-[#124B35] font-semibold'
            : 'text-[#718078] hover:text-[#17251E] hover:bg-[#F7F9F7]'
        }`}
        title={collapsed ? item.label : undefined}
      >
        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#124B35]' : 'text-[#718078]'}`} />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F9F7] flex overflow-x-hidden">
      {/* Mobile drawer overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Primary Navigation"
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-white border-r border-[#E5ECE7] flex flex-col transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 border-b border-[#E5ECE7] flex items-center justify-between gap-2 shrink-0">
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-8 h-8 rounded-xl bg-[#E8F5E9] border border-[#C5E1C8] text-[#124B35] flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 fill-[#1D7650] text-[#1D7650]" />
              <Leaf className="w-2.5 h-2.5 text-[#124B35] absolute -top-0.5 -right-0.5" />
            </div>
            {!collapsed && (
              <span className="font-extrabold text-[#124B35] text-base tracking-tight truncate">
                HealthHub
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[#718078] hover:text-[#124B35] hover:bg-[#E8F5E9]/60"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-[#718078] hover:bg-[#F7F9F7]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navTop.map(renderNavLink)}

          {/* Expandable Health Tracking Group */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setTrackingOpen(!trackingOpen)}
              aria-expanded={trackingOpen}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isTrackingActive
                  ? 'text-[#124B35] bg-[#E8F5E9]/50 font-semibold'
                  : 'text-[#718078] hover:text-[#17251E] hover:bg-[#F7F9F7]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Activity className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Health Tracking</span>}
              </span>
              {!collapsed &&
                (trackingOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                ))}
            </button>

            {trackingOpen && !collapsed && (
              <div className="mt-1 ml-3 pl-3 border-l border-[#E5ECE7] space-y-0.5">
                {TRACKING_CHILDREN.map((sub) => {
                  const SubIcon = sub.icon;
                  const active = pathname === sub.href || (sub.alias && pathname === sub.alias);
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#E8F5E9] text-[#124B35] font-semibold'
                          : 'text-[#718078] hover:text-[#17251E] hover:bg-[#F7F9F7]'
                      }`}
                    >
                      <SubIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>{sub.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-1 space-y-1">{navBottom.map(renderNavLink)}</div>
        </nav>

        <div className="p-3 border-t border-[#E5ECE7] space-y-2 shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#E8F5E9]/60 text-[11px] font-medium text-[#124B35]">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#1D7650]" />
              <span>Private Vault Protected</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#718078] hover:text-[#D9534F] hover:bg-[#FDECEC]/60 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-[#E5ECE7] px-4 md:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#718078] hover:text-[#17251E] hover:bg-[#F7F9F7]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleGlobalSearch} className="relative max-w-md w-full hidden sm:block">
              <Search className="w-4 h-4 text-[#718078] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search health articles & guides..."
                aria-label="Global search"
                className="w-full pl-9 pr-4 py-2 text-xs bg-[#F7F9F7] border border-[#E5ECE7] rounded-lg text-[#17251E] placeholder-[#718078] focus:outline-none focus:bg-white focus:border-[#124B35]"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/dashboard/notifications"
              aria-label="Notifications"
              className="relative p-2 rounded-lg text-[#718078] hover:text-[#124B35] hover:bg-[#E8F5E9]/60 transition-colors"
            >
              <Bell className="w-5 h-5" />
              {user?.unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#124B35] text-white text-[10px] font-bold flex items-center justify-center">
                  {user.unreadNotifications > 9 ? '9+' : user.unreadNotifications}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                aria-expanded={profileMenuOpen}
                className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-[#F7F9F7] transition-colors"
              >
                <Avatar src={user?.avatar} name={user?.name} size="sm" />
                <div className="hidden md:block text-left">
                  <div className="text-xs font-semibold text-[#17251E] leading-tight">
                    {user?.name}
                  </div>
                  <div className="text-[10px] text-[#718078]">Personal Vault</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#718078] hidden md:block" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-[#E5ECE7] rounded-xl shadow-lg py-1.5 z-50">
                  <Link
                    href="/dashboard/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#17251E] hover:bg-[#F7F9F7]"
                  >
                    <User className="w-4 h-4 text-[#718078]" /> Health Profile
                  </Link>
                  <Link
                    href="/dashboard/settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#17251E] hover:bg-[#F7F9F7]"
                  >
                    <Settings className="w-4 h-4 text-[#718078]" /> Account Settings
                  </Link>
                  <div className="my-1 border-t border-[#E5ECE7]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-[#D9534F] hover:bg-[#FDECEC]/60"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
