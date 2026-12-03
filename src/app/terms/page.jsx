import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PageHeading } from '@/components/ui/PageHeading';
import { Card, CardContent } from '@/components/ui/Card';

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7]">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <PageHeading
          eyebrow="Legal"
          title="Terms and Conditions"
          description="Guidelines for using the Personal Health Platform and participating safely in communities."
        />
        <Card>
          <CardContent className="p-6 space-y-4 text-sm text-[#718078] leading-relaxed">
            <p>
              This platform is provided for personal health organization, educational reading, and supportive peer discussions.
            </p>
            <p>
              Members agree not to impersonate medical professionals, offer unverified medical prescriptions, or share another individual&apos;s private health information.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
