import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Lock, Activity, Users, BookOpen, Target } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export const metadata = {
  title: 'About HealthHub | Personal Health Journey & Community',
  description: 'Our mission, educational review standards, and privacy-first platform design.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />

      <main className="flex-1 py-12 md:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Header */}
          <div className="text-center space-y-4">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#124B35] bg-[#E8F5E9] px-3 py-1 rounded-full border border-[#C5E1C8]">
              Our Mission &amp; Philosophy
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold text-[#17251E] tracking-tight">
              Empowering Individuals Through Privacy, Knowledge &amp; Community
            </h1>
            <p className="text-[#5E7066] text-base md:text-lg leading-relaxed max-w-2xl mx-auto">
              HealthHub was built to bring together reliable health education, private personal tracking, and supportive peer communities in one calm, organized space.
            </p>
          </div>

          {/* The 4 Principles In Depth */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-[#17251E]">The Four Pillars</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#E8F5E9] text-[#124B35] flex items-center justify-center font-bold">
                    <BookOpen className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#17251E]">1. Learn (Health Education)</h3>
                    <p className="text-xs text-[#1D7650] font-medium">Clear, reviewed guides</p>
                  </div>
                </div>
                <p className="text-sm text-[#5E7066] leading-relaxed">
                  Published health articles include category organization, reading times, and cited references so you can learn at your own pace.
                </p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#E8F5E9] text-[#124B35] flex items-center justify-center font-bold">
                    <Activity className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#17251E]">2. Track (Private Vault)</h3>
                    <p className="text-xs text-[#1D7650] font-medium">Strict user isolation</p>
                  </div>
                </div>
                <p className="text-sm text-[#5E7066] leading-relaxed">
                  Your symptoms, medicine schedules, appointments, documents, and daily reflections are scoped to your authenticated account with server-side ownership checks.
                </p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#E8F5E9] text-[#124B35] flex items-center justify-center font-bold">
                    <Users className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#17251E]">3. Connect (Peer Community)</h3>
                    <p className="text-xs text-[#1D7650] font-medium">Optional anonymity</p>
                  </div>
                </div>
                <p className="text-sm text-[#5E7066] leading-relaxed">
                  Participate in topic discussions, ask questions, or share experiences with explicit sharing controls and optional anonymous posting.
                </p>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#E8F5E9] text-[#124B35] flex items-center justify-center font-bold">
                    <Target className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#17251E]">4. Improve (Daily Habits)</h3>
                    <p className="text-xs text-[#1D7650] font-medium">User-configured goals</p>
                  </div>
                </div>
                <p className="text-sm text-[#5E7066] leading-relaxed">
                  Track personalized wellness goals—nutrition, hydration, sleep consistency, and measurements—with clear history and progress views.
                </p>
              </Card>
            </div>
          </div>

          {/* Privacy & Security */}
          <div id="privacy" className="bg-[#124B35] text-white p-8 rounded-2xl space-y-4">
            <div className="flex items-center gap-3">
              <Lock className="w-6 h-6 text-[#A7DFB9]" aria-hidden="true" />
              <h2 className="text-xl font-bold">Privacy &amp; Data Protection</h2>
            </div>
            <p className="text-sm text-[#D2E8DA] leading-relaxed">
              Personal health records are sensitive by nature. HealthHub enforces strict separation between your private vault and public spaces:
            </p>
            <ul className="text-sm text-[#D2E8DA] space-y-2 list-disc list-inside">
              <li>Passwords are protected with bcrypt adaptive salted hashing.</li>
              <li>Private records (symptoms, medicines, journal entries, documents) require authenticated ownership checks.</li>
              <li>No personal health information is sold to third-party data brokers or advertisers.</li>
              <li>Document downloads are streamed through authenticated server routes with private no-store caching.</li>
            </ul>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
