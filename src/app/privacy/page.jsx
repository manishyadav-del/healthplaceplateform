import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PageHeading } from '@/components/ui/PageHeading';
import { Card, CardContent } from '@/components/ui/Card';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7]">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <PageHeading
          eyebrow="Legal & Privacy"
          title="Privacy Policy"
          description="Your personal health records are private by default and isolated to your authenticated account."
        />
        <Card>
          <CardContent className="p-6 space-y-4 text-sm text-[#718078] leading-relaxed">
            <p>
              Personal Health Platform stores your measurements, symptoms, medications, appointments, journal entries, and uploaded documents in private, user-scoped storage.
            </p>
            <p>
              Private health records are never shared publicly or with community members unless you explicitly choose to share a summary snippet. Medical documents remain restricted to your private vault.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
