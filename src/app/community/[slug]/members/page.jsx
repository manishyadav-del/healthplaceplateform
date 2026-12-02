'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Users, Shield } from 'lucide-react';

export default function CommunityMembersPage() {
  const { slug } = useParams();
  const [community, setCommunity] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/communities/${slug}/members`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Unable to load members');
        setCommunity(d.community);
        setMembers(d.members || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-teal-600" />
            <span>{community?.name || slug} Members</span>
          </h1>
          <Link href={`/communities/${slug}`} className="text-xs font-semibold text-teal-700 hover:underline">
            ← Back to Community
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading members..." />
        ) : error ? (
          <Card><CardContent className="p-6 text-sm text-rose-600">{error}</CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {members.map((m) => (
              <Card key={m.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm text-slate-900">{m.user?.name}</div>
                    <div className="text-xs text-slate-500">
                      Joined {new Date(m.joinedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    <Shield className="w-3 h-3 text-teal-600" /> {m.role}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
