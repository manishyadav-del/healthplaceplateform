import React from 'react';
import Link from 'next/link';
import { Activity, ShieldCheck, Heart, AlertTriangle } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      {/* Top Banner: Emergency Notice */}
      <div className="bg-slate-950 border-b border-slate-800/80 py-2.5 px-4 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-400">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>
              <strong>Medical Disclaimer:</strong> This platform is designed for health education, peer connection, and personal health tracking. It does not provide medical diagnosis or replace consultation with licensed clinicians.
            </span>
          </div>
          <div className="text-slate-400">
            In an emergency, immediately call <strong className="text-white">911</strong> (US) or your local emergency service.
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand info */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center text-white font-bold">
                <Activity className="w-5 h-5" />
              </div>
              <span className="font-bold text-white text-lg tracking-tight">
                Health<span className="text-teal-400">Journey</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              A private, secure health journey and community ecosystem built around four core principles:
            </p>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-400">
              <span>Learn</span>
              <span>→</span>
              <span>Track</span>
              <span>→</span>
              <span>Connect</span>
              <span>→</span>
              <span>Improve</span>
            </div>
          </div>

          {/* Learn & Explore */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Learn Health
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/health" className="hover:text-teal-400 transition">
                  Knowledge Hub
                </Link>
              </li>
              <li>
                <Link href="/health/categories" className="hover:text-teal-400 transition">
                  Health Categories
                </Link>
              </li>
              <li>
                <Link href="/health?category=digestive-health" className="hover:text-teal-400 transition">
                  Digestive Health
                </Link>
              </li>
              <li>
                <Link href="/health?category=cardiovascular-care" className="hover:text-teal-400 transition">
                  Cardiovascular Care
                </Link>
              </li>
              <li>
                <Link href="/health?category=mental-wellness" className="hover:text-teal-400 transition">
                  Mental Wellness & Sleep
                </Link>
              </li>
            </ul>
          </div>

          {/* Communities */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Communities
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/communities" className="hover:text-teal-400 transition">
                  Browse Communities
                </Link>
              </li>
              <li>
                <Link href="/communities/digestive-health-circle" className="hover:text-teal-400 transition">
                  Digestive Health Circle
                </Link>
              </li>
              <li>
                <Link href="/communities/mental-wellness-mindfulness" className="hover:text-teal-400 transition">
                  Mental Wellness Support
                </Link>
              </li>
              <li>
                <Link href="/communities/chronic-health-warriors" className="hover:text-teal-400 transition">
                  Chronic Health Warriors
                </Link>
              </li>
            </ul>
          </div>

          {/* Privacy & Security */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Privacy & Trust
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-400" />
                <span>Zero Public Exposure of Private Vault</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-400" />
                <span>Encrypted Hashed Credentials</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-400" />
                <span>Verified Author Review Standards</span>
              </li>
              <li className="pt-2">
                <Link href="/about" className="text-teal-400 hover:underline">
                  Read our Security Architecture →
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} Personal Health Journey & Community Platform. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/about" className="hover:text-slate-400">
              About
            </Link>
            <Link href="/about#privacy" className="hover:text-slate-400">
              Privacy Shield
            </Link>
            <Link href="/about#terms" className="hover:text-slate-400">
              Community Guidelines
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
