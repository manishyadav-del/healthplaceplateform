'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, Leaf, Eye, EyeOff, AlertCircle, ChevronDown } from 'lucide-react';

const MONTHS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [dobYear, setDobYear] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobDay, setDobDay] = useState('');
  const [isCaregiver, setIsCaregiver] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const list = [];
    for (let y = currentYear; y >= 1920; y -= 1) {
      list.push(String(y));
    }
    return list;
  }, []);

  const days = useMemo(() => {
    const y = Number(dobYear) || 2000;
    const m = Number(dobMonth) || 1;
    const maxDays = new Date(y, m, 0).getDate();
    return Array.from({ length: maxDays }, (_, idx) => String(idx + 1).padStart(2, '0'));
  }, [dobYear, dobMonth]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    const hasAnyDob = Boolean(dobYear || dobMonth || dobDay);
    const hasFullDob = Boolean(dobYear && dobMonth && dobDay);
    if (hasAnyDob && !hasFullDob) {
      setError('Please select Year, Month, and Day for your date of birth.');
      return;
    }

    if (!agreedTerms) {
      setError('Please agree to the Terms & Conditions to create your account.');
      return;
    }

    const dateOfBirth = hasFullDob ? `${dobYear}-${dobMonth}-${dobDay}` : null;

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          dateOfBirth,
          isCaregiver,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to register account.');
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
            <span className="font-bold">Already a member?</span>{' '}
            <Link href="/login" className="text-[#1D7650] hover:underline font-medium">
              Sign in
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

        <form onSubmit={handleRegister} className="space-y-5">
          {/* Email */}
          <div>
            <label htmlFor="register-email" className="block text-sm text-[#17251E]">
              Email
            </label>
            <p className="text-xs text-[#718078] mt-0.5 mb-1.5">
              Your email address will not be shared with anyone
            </p>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="block text-sm text-[#17251E]">
              Password
            </label>
            <p className="text-xs text-[#718078] mt-0.5 mb-1.5">
              At least 8 characters, with 1 uppercase letter and 1 number
            </p>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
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

          {/* Name / Username */}
          <div>
            <label htmlFor="register-name" className="block text-sm text-[#17251E]">
              Name
            </label>
            <p className="text-xs text-[#718078] mt-0.5 mb-1.5">
              Your profile remains private by default until you choose to share.
            </p>
            <input
              id="register-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Alex Johnson"
              className="w-full h-10 px-3 text-sm bg-white border border-[#D5DED8] text-[#17251E] placeholder-[#9AA8A0] focus:outline-none focus:border-[#124B35]"
            />
          </div>

          {/* Date of Birth (YEAR / MONTH / DAY pill selects) */}
          <div>
            <span className="block text-sm text-[#17251E]">Date of birth</span>
            <p className="text-xs text-[#718078] mt-0.5 mb-2">
              Kept private in your HealthHub profile by default.
            </p>

            <div className="grid grid-cols-3 gap-2.5">
              {/* YEAR */}
              <div>
                <label
                  htmlFor="dob-year"
                  className="block text-[11px] font-medium uppercase tracking-wider text-[#17251E] mb-1"
                >
                  YEAR
                </label>
                <div className="relative">
                  <select
                    id="dob-year"
                    value={dobYear}
                    onChange={(e) => setDobYear(e.target.value)}
                    className="w-full h-10 pl-3.5 pr-8 text-xs bg-white border border-[#D5DED8] rounded-full appearance-none text-[#17251E] focus:outline-none focus:border-[#124B35]"
                  >
                    <option value=""> </option>
                    {years.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#718078] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* MONTH */}
              <div>
                <label
                  htmlFor="dob-month"
                  className="block text-[11px] font-medium uppercase tracking-wider text-[#17251E] mb-1"
                >
                  MONTH
                </label>
                <div className="relative">
                  <select
                    id="dob-month"
                    value={dobMonth}
                    onChange={(e) => setDobMonth(e.target.value)}
                    className="w-full h-10 pl-3.5 pr-8 text-xs bg-white border border-[#D5DED8] rounded-full appearance-none text-[#17251E] focus:outline-none focus:border-[#124B35]"
                  >
                    <option value=""> </option>
                    {MONTHS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#718078] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* DAY */}
              <div>
                <label
                  htmlFor="dob-day"
                  className="block text-[11px] font-medium uppercase tracking-wider text-[#17251E] mb-1"
                >
                  DAY
                </label>
                <div className="relative">
                  <select
                    id="dob-day"
                    value={dobDay}
                    onChange={(e) => setDobDay(e.target.value)}
                    className="w-full h-10 pl-3.5 pr-8 text-xs bg-white border border-[#D5DED8] rounded-full appearance-none text-[#17251E] focus:outline-none focus:border-[#124B35]"
                  >
                    <option value=""> </option>
                    {days.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-[#718078] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Caregiver & Terms Checkboxes */}
          <div className="space-y-3 pt-1">
            <label className="flex items-start gap-2.5 text-xs text-[#17251E] cursor-pointer">
              <input
                type="checkbox"
                checked={isCaregiver}
                onChange={(e) => setIsCaregiver(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#124B35] border-[#D5DED8]"
              />
              <span className="leading-relaxed">
                I am joining as a caregiver for someone else
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-[#17251E] cursor-pointer">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#124B35] border-[#D5DED8]"
              />
              <span className="leading-relaxed">
                I agree to the HealthHub{' '}
                <Link href="/terms" className="text-[#1D7650] hover:underline">
                  terms &amp; conditions of use
                </Link>{' '}
                and{' '}
                <Link href="/privacy" className="text-[#1D7650] hover:underline">
                  privacy policy
                </Link>
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#F5CE27] hover:bg-[#E5BE1A] text-[#17251E] text-sm font-bold transition-colors disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Join now!'}
          </button>
        </form>
      </div>
    </div>
  );
}
