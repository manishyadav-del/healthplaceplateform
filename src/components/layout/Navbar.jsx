'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  X,
  LogOut,
  User,
  LayoutDashboard,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';

const BASE_NAV_LINKS = [
  {
    id: 'home',
    href: '/',
    label: 'HOME',
    match: (pathname) => pathname === '/',
  },
  {
    id: 'community',
    href: '/communities',
    authHref: '/community/feed',
    label: 'COMMUNITY',
    match: (pathname) =>
      pathname === '/communities' ||
      pathname.startsWith('/communities/') ||
      pathname === '/community' ||
      pathname.startsWith('/community/'),
  },
  {
    id: 'events',
    href: '/events',
    label: 'EVENTS',
    match: (pathname) => pathname === '/events' || pathname.startsWith('/events/'),
  },
  {
    id: 'my-health',
    href: '/dashboard',
    label: 'MY HEALTH',
    match: (pathname) =>
      (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) &&
      !pathname.startsWith('/dashboard/medicines') &&
      !pathname.startsWith('/dashboard/medications'),
  },
  {
    id: 'conditions',
    href: '/conditions',
    label: 'CONDITIONS',
    match: (pathname) => pathname === '/conditions' || pathname.startsWith('/conditions/'),
  },
  {
    id: 'treatments',
    href: '/treatments',
    label: 'TREATMENTS',
    match: (pathname) =>
      pathname === '/treatments' ||
      pathname.startsWith('/treatments/') ||
      pathname.startsWith('/dashboard/medicines') ||
      pathname.startsWith('/dashboard/medications'),
  },
  {
    id: 'blog',
    href: '/health',
    label: 'BLOG',
    match: (pathname) => pathname === '/health' || pathname.startsWith('/health/'),
  },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/me', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
        }
        setAuthLoaded(true);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setAuthLoaded(true);
        }
      });

    return () => controller.abort();
  }, [pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network error on logout redirect
    }
    setUser(null);
    setProfileMenuOpen(false);
    router.push('/login');
    router.refresh();
  };

  const navLinks = BASE_NAV_LINKS.map((item) => ({
    ...item,
    href: user && item.authHref ? item.authHref : item.href,
    isActive: item.match(pathname || '/'),
  }));

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[#E5ECE7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 shrink-0 text-[21px] font-extrabold tracking-tight text-[#18372f] whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#176b53] rounded-lg"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 bg-[#176b53] text-white rounded-[9px_9px_9px_3px] text-xl font-bold leading-none">
            +
          </span>
          <span>healthhub</span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center h-full gap-1 xl:gap-3"
        >
          {navLinks.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.isActive ? 'page' : undefined}
              className={`h-full inline-flex items-center px-3 text-[13px] font-bold uppercase tracking-wider border-b-[3px] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#124B35] ${
                item.isActive
                  ? 'border-[#F5CE27] text-[#4B5550]'
                  : 'border-transparent text-[#17251E] hover:text-[#176b53] hover:border-[#E5ECE7]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!authLoaded ? (
            <div className="hidden sm:flex items-center gap-2.5">
              <div className="h-9 w-20 bg-[#F7F9F7] animate-pulse" />
              <div className="h-9 w-24 bg-[#F7F9F7] animate-pulse" />
            </div>
          ) : user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Button href="/dashboard" variant="secondary" size="sm" className="gap-1.5">
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Button>
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border border-[#E5ECE7] hover:bg-[#F7F9F7] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#124B35]"
                >
                  <Avatar name={user.name || user.username || 'Member'} size="sm" />
                  <ChevronDown className="w-3.5 h-3.5 text-[#718078]" />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-52 bg-white border border-[#E5ECE7] rounded-xl shadow-lg py-1.5 z-50"
                  >
                    <div className="px-3.5 py-2 border-b border-[#E5ECE7]">
                      <p className="text-sm font-semibold text-[#17251E] truncate">
                        {user.name || user.username}
                      </p>
                      <p className="text-xs text-[#718078] truncate">{user.email}</p>
                    </div>
                    <Link
                      href="/dashboard/profile"
                      role="menuitem"
                      className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#17251E] hover:bg-[#F7F9F7]"
                    >
                      <User className="w-4 h-4 text-[#718078]" />
                      Profile &amp; Privacy
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#D9534F] hover:bg-red-50 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2.5">
              <Link
                href="/login"
                className="inline-flex items-center justify-center px-5 py-2 text-sm font-medium text-[#17251E] bg-white border border-[#5E7066] hover:bg-[#F7F9F7] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#124B35]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center px-5 py-2 text-sm font-bold text-[#17251E] bg-[#F5CE27] hover:bg-[#E5BE1A] transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#124B35]"
              >
                Join now!
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="lg:hidden p-2 rounded-md border border-[#E5ECE7] text-[#17251E] hover:bg-[#F7F9F7] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E5ECE7] bg-white">
          <div className="px-4 py-4 space-y-3">
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              {navLinks.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={item.isActive ? 'page' : undefined}
                  className={`px-3.5 py-2.5 text-sm font-bold uppercase tracking-wider border-l-4 transition-colors ${
                    item.isActive
                      ? 'border-[#F5CE27] bg-[#F7F9F7] text-[#4B5550]'
                      : 'border-transparent text-[#17251E] hover:bg-[#F7F9F7] hover:text-[#176b53]'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="pt-3 border-t border-[#E5ECE7]">
              {user ? (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-[#17251E] hover:bg-[#F7F9F7]"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#718078]" />
                    Dashboard
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm font-medium text-[#17251E] hover:bg-[#F7F9F7]"
                  >
                    <User className="w-4 h-4 text-[#718078]" />
                    Profile &amp; Privacy
                  </Link>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleLogout}
                    className="w-full justify-center"
                  >
                    <LogOut className="w-4 h-4 mr-1.5" />
                    Sign Out
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-[#17251E] bg-white border border-[#5E7066] hover:bg-[#F7F9F7] transition-colors"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-[#17251E] bg-[#F5CE27] hover:bg-[#E5BE1A] transition-colors"
                  >
                    Join now!
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
