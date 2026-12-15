'use client';

import { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ErrorState } from '@/components/ui/ErrorState';
import { EVENT_TYPES } from '@/lib/events';
import { formatEventTime } from '@/lib/eventFormat';
import { CalendarDays, MapPin, Video, Users, Download } from 'lucide-react';

function Section({ title, children }) {
  return (
    <section className="space-y-1.5">
      <h2 className="text-sm font-bold uppercase tracking-wider text-[#44584D]">{title}</h2>
      <div className="text-sm text-[#17251E] whitespace-pre-line leading-relaxed">{children}</div>
    </section>
  );
}

export default function EventDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${id}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(res.status === 404 ? 'Event not found.' : 'Unable to load event.');
      setEvent((await res.json()).event);
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/events/${id}/register`, { method: event.myStatus ? 'DELETE' : 'POST' });
      if (res.status === 401) return router.push('/login');
      if (!res.ok) setError((await res.json()).error || 'Action failed');
      await load();
    } finally {
      setBusy(false);
    }
  };

  const ended = event && new Date(event.endsAt) < new Date();
  const tags = event?.conditionTags?.split(',').map((t) => t.trim()).filter(Boolean) || [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />
      <main className="flex-1 py-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <Link href="/events" className="text-xs font-semibold text-[#1D7650] hover:underline">← All events</Link>
          {!event && !error && <LoadingSpinner text="Loading event..." />}
          {!event && error && <ErrorState message={error} onRetry={load} />}
          {event && (
            <article className="mt-4 bg-white rounded-xl border border-[#E5ECE7] p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F5E9] text-[#124B35]">{EVENT_TYPES[event.type]}</span>
                {event.status === 'CANCELLED' && <span className="ml-2 text-[11px] font-semibold text-rose-600">Cancelled</span>}
                {event.status !== 'APPROVED' && event.status !== 'CANCELLED' && <span className="ml-2 text-[11px] font-semibold text-amber-600">Pending approval</span>}
                <h1 className="text-2xl sm:text-3xl font-semibold leading-tight">{event.title}</h1>
                <p className="text-xs text-[#5E7066]">Hosted by {event.host?.name}</p>
              </div>

              <div className="text-sm text-[#44584D] space-y-1.5">
                <p className="flex items-center gap-2"><CalendarDays className="w-4 h-4" />{formatEventTime(event)}</p>
                {event.location && <p className="flex items-center gap-2"><MapPin className="w-4 h-4" />{event.location}</p>}
                <p className="flex items-center gap-2"><Users className="w-4 h-4" />{event.registeredCount}{event.capacity ? ` / ${event.capacity}` : ''} registered{event.waitlistCount ? ` · ${event.waitlistCount} waitlisted` : ''}</p>
              </div>

              {event.status === 'APPROVED' && !ended && (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={toggle}
                    disabled={busy}
                    className={`px-6 py-2.5 rounded-full text-sm font-semibold disabled:opacity-60 ${
                      event.myStatus ? 'border border-[#5E7066] text-[#17251E] bg-white' : 'bg-[#124B35] hover:bg-[#0D3827] text-white'
                    }`}
                  >
                    {busy ? 'Please wait…' : event.myStatus ? (event.myStatus === 'WAITLISTED' ? 'Leave waitlist' : 'Cancel registration') : event.isFull ? 'Join waitlist' : 'Register'}
                  </button>
                  <a href={`/api/events/${id}/ics`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D7650] hover:underline">
                    <Download className="w-4 h-4" /> Add to calendar
                  </a>
                </div>
              )}

              {event.myStatus === 'REGISTERED' && event.meetingUrl && (
                <a href={event.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E8F5E9] text-[#124B35] text-sm font-semibold">
                  <Video className="w-4 h-4" /> Join the video session
                </a>
              )}
              {event.hasMeetingUrl && !event.meetingUrl && (
                <p className="text-xs text-[#718078]">The video link is shown here once you are registered.</p>
              )}

              <Section title="About">{event.description}</Section>
              {event.agenda && <Section title="Agenda">{event.agenda}</Section>}
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-[#F2F4F2] text-[#44584D]">{t}</span>)}
                </div>
              )}
              {ended && (event.recordingUrl || event.resources) && (
                <Section title="Recording & resources">
                  {event.recordingUrl && <a href={event.recordingUrl} target="_blank" rel="noopener noreferrer" className="text-[#1D7650] font-semibold hover:underline block">Watch the recording</a>}
                  {event.resources}
                </Section>
              )}
              <p className="text-[11px] text-[#718078] border-t border-[#E5ECE7] pt-4">
                Events share general information and peer support, not medical advice.
              </p>
            </article>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
