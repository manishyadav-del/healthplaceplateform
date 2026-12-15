'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { EVENT_TYPES } from '@/lib/events';
import { formatEventTime } from '@/lib/eventFormat';
import { CalendarDays, MapPin, Video, Users } from 'lucide-react';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [type, setType] = useState('');
  const [when, setWhen] = useState('upcoming');
  const [mine, setMine] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const p = new URLSearchParams({ when });
      if (type) p.set('type', type);
      if (mine) p.set('mine', 'true');
      const res = await fetch(`/api/events?${p}`, { signal });
      if (res.status === 401) throw new Error('Sign in to see your registered events.');
      if (!res.ok) throw new Error('Unable to load events.');
      setEvents((await res.json()).events || []);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type, when, mine]);

  useEffect(() => {
    const c = new AbortController();
    load(c.signal);
    return () => c.abort();
  }, [load]);

  const pill = (active) =>
    `px-3 py-1 rounded-full text-xs font-medium transition-colors ${
      active ? 'bg-[#124B35] text-white' : 'bg-white border border-[#E5ECE7] text-[#44584D] hover:border-[#124B35]/40'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />
      <section className="bg-gradient-to-b from-[#F2F9F7] to-white border-b border-[#E5ECE7]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
          <h1 className="text-3xl sm:text-4xl font-normal tracking-tight">Community Events</h1>
          <p className="text-sm sm:text-base text-[#44584D] mt-3 max-w-xl">
            Webinars, live Q&amp;As, support groups and meetups hosted by verified experts and community leads.
          </p>
        </div>
      </section>

      <main className="flex-1 py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap gap-1.5 items-center">
            <button className={pill(when === 'upcoming')} onClick={() => setWhen('upcoming')}>Upcoming</button>
            <button className={pill(when === 'past')} onClick={() => setWhen('past')}>Past</button>
            <span className="w-px h-5 bg-[#E5ECE7] mx-1" />
            <button className={pill(!type)} onClick={() => setType('')}>All types</button>
            {Object.entries(EVENT_TYPES).map(([k, label]) => (
              <button key={k} className={pill(type === k)} onClick={() => setType(k)}>{label}</button>
            ))}
            <span className="w-px h-5 bg-[#E5ECE7] mx-1" />
            <button className={pill(mine)} onClick={() => setMine((m) => !m)}>My events</button>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-44 rounded-xl" />)}</div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => load()} />
          ) : events.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No events found" description="Check back soon or change the filters." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {events.map((e) => (
                <Link key={e.id} href={`/events/${e.id}`} className="bg-white rounded-xl border border-[#E5ECE7] p-5 space-y-3 hover:shadow-md transition-shadow block">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#E8F5E9] text-[#124B35]">{EVENT_TYPES[e.type]}</span>
                    {e.myStatus && (
                      <span className="text-[11px] font-semibold text-[#1D7650]">{e.myStatus === 'WAITLISTED' ? 'Waitlisted' : 'Registered ✓'}</span>
                    )}
                  </div>
                  <h2 className="text-base font-bold leading-snug">{e.title}</h2>
                  <p className="text-xs text-[#5E7066] line-clamp-2">{e.description}</p>
                  <div className="text-xs text-[#44584D] space-y-1">
                    <p className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" />{formatEventTime(e)}</p>
                    <p className="flex items-center gap-1.5">
                      {e.type === 'MEETUP' ? <MapPin className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                      {e.type === 'MEETUP' ? e.location || 'In person' : 'Online'}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      {e.registeredCount}{e.capacity ? ` / ${e.capacity}` : ''} registered{e.isFull ? ' · Full (waitlist open)' : ''}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
