import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ShieldCheck, Lock, Activity, Users, BookOpen, Sparkles, HeartHandshake } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';

export const metadata = {
  title: 'About Our Platform | Personal Health Journey & Community Platform',
  description: 'Our mission, medical review standards, and privacy-first architectural pledge.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-12 md:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Header */}
          <div className="text-center space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
              Our Mission & Philosophy
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
              Empowering Individuals Through Privacy, Knowledge & Community
            </h1>
            <p className="text-slate-600 text-base md:text-lg leading-relaxed max-w-2xl mx-auto">
              We built the Personal Health Journey Platform to solve a fundamental problem: modern healthcare is fragmented, difficult to track individually, and often isolating.
            </p>
          </div>

          {/* The 4 Principles In Depth */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900">The Four Pillars</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">1. Learn (Verified Knowledge)</h3>
                    <p className="text-xs text-teal-700 font-medium">No medical misinformation</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Every health article published on this platform must undergo review by board-certified clinical reviewers. References and cited peer-reviewed sources are visible on every guide.
                </p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">2. Track (Private Vault)</h3>
                    <p className="text-xs text-blue-700 font-medium">Strict user isolation</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Your symptoms, medicine schedules, appointments, and daily reflections are strictly isolated to your authenticated account. Database ownership checks verify every read and write.
                </p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">3. Connect (Peer Community)</h3>
                    <p className="text-xs text-emerald-700 font-medium">Anonymous support options</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Healing happens faster with peers who understand what living with a condition is like. Participate in topic discussions, ask questions, or share recovery stories with complete anonymity options.
                </p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">4. Improve (Daily Wellness)</h3>
                    <p className="text-xs text-amber-700 font-medium">Measurable personal milestones</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Transform insights into habits. Track personalized wellness goals (hydration, sleep consistency, aerobic health), earn badges, and celebrate personal milestones.
                </p>
              </Card>
            </div>
          </div>

          {/* Privacy & Security Guarantee */}
          <div id="privacy" className="bg-slate-900 text-white p-8 rounded-2xl space-y-4">
            <div className="flex items-center gap-3">
              <Lock className="w-7 h-7 text-teal-400" />
              <h2 className="text-xl font-bold">Our Privacy Guarantee</h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              We believe that health records are deeply sacred personal assets. We maintain a zero-compromise architectural standard:
            </p>
            <ul className="text-sm text-slate-300 space-y-2 list-disc list-inside">
              <li>Passwords are protected with bcrypt adaptive salted hashing.</li>
              <li>Private records (symptoms, medicines, documents) have zero public API endpoints.</li>
              <li>No personal health information is sold to third-party data brokers or advertisers.</li>
              <li>Every document uploaded to the Vault is verified by ownership token checks.</li>
            </ul>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
