import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PageHeading } from '@/components/ui/PageHeading';
import { Card, CardContent } from '@/components/ui/Card';

export default function HealthDisclaimerPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7]">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <PageHeading
          eyebrow="Important Notice"
          title="Health Disclaimer"
          description="Educational and personal tracking tool — not a substitute for professional medical care."
        />
        <Card>
          <CardContent className="p-6 space-y-4 text-sm text-[#718078] leading-relaxed">
            <p>
              Information published on Personal Health Platform is intended solely for general health education and personal wellness organization. It does not constitute medical diagnosis, treatment advice, or medication dosage recommendations.
            </p>
            <p>
              Always consult a licensed physician or qualified healthcare provider regarding any medical condition or treatment decision. In a medical emergency, call your local emergency service immediately.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
