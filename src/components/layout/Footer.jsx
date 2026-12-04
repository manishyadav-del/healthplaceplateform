'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, Leaf, Facebook, Twitter, Youtube, Linkedin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-[#124B35] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-5">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <div className="relative w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white">
              <Heart className="w-5 h-5 fill-white text-white" />
              <Leaf className="w-3 h-3 text-[#A7DFB9] absolute -top-0.5 -right-0.5" />
            </div>
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight text-white">HealthHub</div>
              <div className="text-[11px] text-[#C6E6D2]">Your Health. Our Priority.</div>
            </div>
          </Link>

          {/* Center Links */}
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#E0F2E7]">
            <Link href="/about" className="hover:text-white transition-colors">About</Link>
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms and Conditions</Link>
            <Link href="/disclaimer" className="hover:text-white transition-colors">Health Disclaimer</Link>
          </nav>

          {/* Social Links */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="#facebook"
              aria-label="Facebook"
              className="w-8 h-8 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white hover:text-[#124B35] transition-colors"
            >
              <Facebook className="w-3.5 h-3.5" />
            </a>
            <a
              href="#twitter"
              aria-label="Twitter"
              className="w-8 h-8 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white hover:text-[#124B35] transition-colors"
            >
              <Twitter className="w-3.5 h-3.5" />
            </a>
            <a
              href="#youtube"
              aria-label="YouTube"
              className="w-8 h-8 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white hover:text-[#124B35] transition-colors"
            >
              <Youtube className="w-3.5 h-3.5" />
            </a>
            <a
              href="#linkedin"
              aria-label="LinkedIn"
              className="w-8 h-8 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white hover:text-[#124B35] transition-colors"
            >
              <Linkedin className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
        <div className="mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#C6E6D2]">
          <span>&copy; {new Date().getFullYear()} HealthHub. All rights reserved.</span>
          <span>For health education and personal tracking only — not a substitute for professional medical advice.</span>
        </div>
      </div>
    </footer>
  );
}
