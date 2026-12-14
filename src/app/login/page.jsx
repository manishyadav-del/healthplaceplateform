'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, Leaf, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed. Please check your credentials.');
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F7F9F7] flex flex-col items-center justify-center py-10 px-4 sm:px-6">
      <div className="w-full max-w-[460px] bg-white border border-[#E5ECE7] border-t-4 border-t-[#F5CE27] shadow-sm px-7 sm:px-11 py-10">
        {/* Centered Logo */}
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-[#E8F5E9] text-[#124B35]">
              <Heart className="w-5 h-5" strokeWidth={2.1} aria-hidden="true" />
              <Leaf
                className="w-3 h-3 text-[#1D7650] absolute -bottom-0.5 -right-0.5 fill-[#E8F5E9]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </span>
            <span className="text-2xl font-bold tracking-tight text-[#124B35]">
              HealthHub
            </span>
          </Link>
        </div>

        {/* Toggle & Heading */}
        <div className="text-center space-y-3 mb-8">
          <p className="text-sm text-[#17251E]">
            <span className="font-bold">New to HealthHub?</span>{' '}
            <Link href="/register" className="text-[#1D7650] hover:underline font-medium">
              Join now!
            </Link>
          </p>
          <h1 className="text-2xl font-normal text-[#17251E] tracking-tight">
            Living better starts here.
          </h1>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 p-3 bg-red-50 border border-[#D9534F]/30 text-[#D9534F] text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          {/* Email */}
          <div>
            <label htmlFor="login-email" className="block text-sm text-[#17251E]">
              Email
            </label>
            <p className="text-xs text-[#718078] mt-0.5 mb-1.5">
              Your email address will not be shared with anyone
            </p>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full h-10 px-3 text-sm bg-white border border-[#D5DED8] text-[#17251E] placeholder-[#9AA8A0] focus:outline-none focus:border-[#124B35]"
            />
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-sm text-[#17251E]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-[#1D7650] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 pl-3 pr-10 text-sm bg-white border border-[#D5DED8] text-[#17251E] placeholder-[#9AA8A0] focus:outline-none focus:border-[#124B35]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5E7066] hover:text-[#17251E]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#F5CE27] hover:bg-[#E5BE1A] text-[#17251E] text-sm font-bold transition-colors disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        {/* Quick Demo Credentials */}
        <div className="mt-7 pt-5 border-t border-[#E5ECE7]">
          <p className="text-[11px] font-semibold text-[#718078] uppercase tracking-wider mb-2.5">
            Quick Test Accounts
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemo('john@healthplatform.org', 'User@12345')}
              className="text-left p-2.5 border border-[#E5ECE7] hover:border-[#1D7650] hover:bg-[#F7F9F7] transition-colors text-xs"
            >
              <span className="font-semibold text-[#17251E] block">Regular User</span>
              <span className="text-[11px] text-[#718078] block truncate">
                john@healthplatform.org
              </span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@healthplatform.org', 'Admin@12345')}
              className="text-left p-2.5 border border-[#E5ECE7] hover:border-[#1D7650] hover:bg-[#F7F9F7] transition-colors text-xs"
            >
              <span className="font-semibold text-[#17251E] block">Admin User</span>
              <span className="text-[11px] text-[#718078] block truncate">
                admin@healthplatform.org
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
