'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Heart,
  Leaf,
  Search,
  Bell,
  Menu,
  X,
  LogOut,
  User,
  LayoutDashboard,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => {});
  }, [pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    router.push(`/health?q=${encodeURIComponent(searchTerm.trim())}`);
    setSearchTerm('');
    setSearchOpen(false);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setDropdownOpen(false);
    router.push('/');
    router.refresh();
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/health', label: 'Health Articles' },
    { href: '/communities', label: 'Communities' },
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E5ECE7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="relative w-9 h-9 rounded-xl bg-[#E8F5E9] border border-[#C5E1C8] flex items-center justify-center text-[#124B35]">
            <Heart className="w-5 h-5 fill-[#1D7650] text-[#1D7650]" />
            <Leaf className="w-3 h-3 text-[#124B35] absolute -top-0.5 -right-0.5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-[#124B35]">
            HealthHub
          </span>
        </Link>

        {/* Center Nav Links */}
        <nav className="hidden lg:flex items-center gap-7">
          {navLinks.map((link) => {
            const active =
              link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm transition-colors ${
                  active
                    ? 'font-bold text-[#124B35]'
                    : 'font-medium text-[#4B5E54] hover:text-[#124B35]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Search, Notifications, Auth */}
        <div className="hidden md:flex items-center gap-3">
          {searchOpen ? (
            <form onSubmit={handleSearch} className="relative w-52">
              <Search className="w-3.5 h-3.5 text-[#718078] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onBlur={() => {
                  if (!searchTerm.trim()) setSearchOpen(false);
                }}
                placeholder="Search health topics..."
                aria-label="Search health topics"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F7F9F7] border border-[#E5ECE7] rounded-full text-[#17251E] placeholder-[#718078] focus:outline-none focus:bg-white focus:border-[#124B35]"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search health topics"
              className="p-2 rounded-full text-[#17251E] hover:bg-[#E8F5E9]/70 hover:text-[#124B35] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {user ? (
            <>
              <Link
                href="/dashboard/notifications"
                aria-label="Notifications"
                className="relative p-2 rounded-full text-[#17251E] hover:bg-[#E8F5E9]"
              >
                <Bell className="w-4 h-4" />
                {user.unreadNotifications > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#D9534F] text-white text-[10px] font-bold flex items-center justify-center">
                    {user.unreadNotifications > 9 ? '9+' : user.unreadNotifications}
                  </span>
                )}
              </Link>
              <Link href="/dashboard">
                <Button size="sm" variant="primary" className="rounded-full px-4">
                  <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
                </Button>
              </Link>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-1.5 p-1 rounded-full hover:bg-[#F7F9F7]"
                >
                  <Avatar src={user.avatar} name={user.name} size="sm" />
                  <ChevronDown className="w-3.5 h-3.5 text-[#718078]" />
                </button>
                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-44 bg-white border border-[#E5ECE7] rounded-xl shadow-lg py-1.5 z-50">
                    <Link
                      href="/dashboard/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 text-xs text-[#17251E] hover:bg-[#F7F9F7]"
                    >
                      <User className="w-3.5 h-3.5" /> Profile
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[#D9534F] hover:bg-[#FDECEC]/60"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link href="/login">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full px-5 border-[#D5E2DA] text-[#17251E] hover:border-[#124B35] hover:text-[#124B35]"
                >
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" variant="primary" className="rounded-full px-5 bg-[#124B35] hover:bg-[#0E3A29]">
                  Sign Up
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
          className="lg:hidden p-2 rounded-lg text-[#17251E] hover:bg-[#F7F9F7]"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E5ECE7] bg-white px-4 py-3 space-y-2">
          <form onSubmit={handleSearch} className="relative mb-2">
            <Search className="w-3.5 h-3.5 text-[#718078] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search health topics..."
              aria-label="Search health topics"
              className="w-full pl-8 pr-3 py-2 text-xs bg-[#F7F9F7] border border-[#E5ECE7] rounded-full text-[#17251E]"
            />
          </form>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-[#17251E] hover:bg-[#E8F5E9]"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#E5ECE7] flex gap-2">
            {user ? (
              <Link href="/dashboard" className="w-full">
                <Button className="w-full rounded-full" size="sm">Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="flex-1">
                  <Button className="w-full rounded-full" size="sm" variant="outline">Login</Button>
                </Link>
                <Link href="/register" className="flex-1">
                  <Button className="w-full rounded-full" size="sm">Sign Up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
