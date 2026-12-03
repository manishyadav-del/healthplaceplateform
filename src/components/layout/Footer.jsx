'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, Leaf } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

export function Footer() {
  const { addToast } = useToast();
  const [email, setEmail] = useState('');

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    addToast('Subscribed to health education updates!');
    setEmail('');
  };

  return (
    <footer className="bg-white border-t border-[#E5ECE7] text-[#17251E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="relative w-9 h-9 rounded-xl bg-[#E8F5E9] border border-[#C5E1C8] flex items-center justify-center text-[#124B35]">
                <Heart className="w-5 h-5 fill-[#1D7650] text-[#1D7650]" />
                <Leaf className="w-3 h-3 text-[#124B35] absolute -top-0.5 -right-0.5" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-bold text-[#124B35]">Personal</div>
                <div className="text-xs font-semibold text-[#17251E]">Health Platform</div>
              </div>
            </div>
            <p className="text-xs text-[#718078]">Healthier Today. Happier Tomorrow.</p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#17251E] mb-3">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-[#718078]">
              <li><Link href="/dashboard" className="hover:text-[#124B35]">Dashboard</Link></li>
              <li><Link href="/dashboard/measurements" className="hover:text-[#124B35]">Health Tracking</Link></li>
              <li><Link href="/communities" className="hover:text-[#124B35]">Communities</Link></li>
              <li><Link href="/health" className="hover:text-[#124B35]">Health Articles</Link></li>
            </ul>
          </div>

          {/* Support & Legal */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#17251E] mb-3">
              Support &amp; Legal
            </h4>
            <ul className="space-y-2 text-xs text-[#718078]">
              <li><Link href="/about" className="hover:text-[#124B35]">About</Link></li>
              <li><Link href="/contact" className="hover:text-[#124B35]">Contact</Link></li>
              <li><Link href="/privacy" className="hover:text-[#124B35]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#124B35]">Terms and Conditions</Link></li>
              <li><Link href="/disclaimer" className="hover:text-[#124B35]">Health Disclaimer</Link></li>
            </ul>
          </div>

          {/* Medical Notice */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#17251E] mb-3">
              Medical Notice
            </h4>
            <p className="text-xs text-[#718078] leading-relaxed">
              For health education, peer connection, and private tracking only. Not a substitute for licensed medical diagnosis or emergency care.
            </p>
          </div>

          {/* Stay Updated */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#17251E] mb-3">
              Stay Updated
            </h4>
            <p className="text-xs text-[#718078] mb-2.5">Get health tips and updates</p>
            <form onSubmit={handleSubscribe} className="flex gap-1.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-[#F7F9F7] border border-[#E5ECE7] rounded-lg focus:outline-none focus:border-[#124B35]"
              />
              <Button type="submit" size="sm">Subscribe</Button>
            </form>
          </div>
        </div>

        <div className="mt-10 pt-5 border-t border-[#E5ECE7] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#718078]">
          <span>&copy; {new Date().getFullYear()} Personal Health Platform. All rights reserved.</span>
          <span className="font-medium text-[#124B35]">Your Health. Our Priority.</span>
        </div>
      </div>
    </footer>
  );
}
