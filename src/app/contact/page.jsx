import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PageHeading } from '@/components/ui/PageHeading';
import { Card, CardContent } from '@/components/ui/Card';
import { Mail, ShieldCheck, Clock } from 'lucide-react';

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7]">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <PageHeading
          eyebrow="Support"
          title="Contact Us"
          description="Reach out for platform support, privacy questions, or community moderation inquiries."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-5 space-y-2">
              <Mail className="w-5 h-5 text-[#124B35]" />
              <h2 className="text-sm font-bold text-[#17251E]">Platform Support</h2>
              <p className="text-xs text-[#718078]">support@healthplatform.org</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 space-y-2">
              <ShieldCheck className="w-5 h-5 text-[#124B35]" />
              <h2 className="text-sm font-bold text-[#17251E]">Privacy Inquiries</h2>
              <p className="text-xs text-[#718078]">privacy@healthplatform.org</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5 space-y-2">
              <Clock className="w-5 h-5 text-[#124B35]" />
              <h2 className="text-sm font-bold text-[#17251E]">Emergency Notice</h2>
              <p className="text-xs text-[#718078]">For medical emergencies, call your local emergency number immediately.</p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
