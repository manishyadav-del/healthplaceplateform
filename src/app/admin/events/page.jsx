'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Plus, Pencil, Check, XCircle, Users, AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EVENT_TYPES } from '@/lib/events';
import { formatEventTime } from '@/lib/eventFormat';

const inputCls = 'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500';
const labelCls = 'block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1';
const STATUS_STYLE = {
  APPROVED: 'bg-emerald-50 text-emerald-700',
  PENDING: 'bg-amber-50 text-amber-700',
  DRAFT: 'bg-slate-100 text-slate-600',
  CANCELLED: 'bg-rose-50 text-rose-700',
};

const EMPTY = {
  title: '', description: '', agenda: '', type: 'WEBINAR', startsAt: '', endsAt: '',
  timezone: 'Asia/Kolkata', capacity: '', location: '', meetingUrl: '', recordingUrl: '',
  resources: '', conditionTags: '', imageUrl: '',
};

// <input type="datetime-local"> works in the browser's local time.
const toLocalInput = (iso) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function Field({ label, children }) {
  return <div><label className={labelCls}>{label}</label>{children}</div>;
}

export default function AdminEventsPage() {
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [regs, setRegs] = useState(null);

  const flash = (m) => { setError(''); setMessage(m); setTimeout(() => setMessage(''), 4000); };

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/events${filter ? `?status=${filter}` : ''}`, { cache: 'no-store' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to load events');
      setEvents(d.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (id, status) => {
    if (status === 'CANCELLED' && !window.confirm('Cancel this event? Registered members will see it as cancelled.')) return;
    const res = await fetch('/api/admin/events', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }),
    });
    const d = await res.json();
    if (!res.ok) return setError(d.error || 'Update failed');
    flash(status === 'APPROVED' ? 'Event approved and now public.' : 'Event cancelled.');
    load();
  };

  const openCreate = () => { setEditingId(null); setForm(EMPTY); setFormError(''); setModal(true); };
  const openEdit = (e) => {
    setEditingId(e.id);
    setForm({
      ...EMPTY,
      ...Object.fromEntries(Object.entries(e).filter(([k, v]) => k in EMPTY && v != null)),
      startsAt: toLocalInput(e.startsAt),
      endsAt: toLocalInput(e.endsAt),
      capacity: e.capacity ?? '',
    });
    setFormError('');
    setModal(true);
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        capacity: form.capacity === '' ? null : Number(form.capacity),
      };
      // Creating goes through the host endpoint; editing through the admin endpoint.
      const res = await fetch(editingId ? '/api/admin/events' : '/api/events', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save event');
      setModal(false);
      flash(editingId ? 'Event updated.' : d.event?.status === 'APPROVED' ? 'Event created and published.' : 'Event submitted for admin approval.');
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const showRegs = async (e) => {
    setRegs({ event: e, list: null });
    const res = await fetch(`/api/admin/events/${e.id}/registrations`);
    const d = await res.json();
    setRegs({ event: e, list: res.ok ? d.registrations : [] });
  };

  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }), className: inputCls });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Events</h1>
            <p className="text-sm text-slate-500 mt-1">Webinars, live Q&amp;As, support groups and meetups. Host submissions need admin approval.</p>
          </div>
          <Button variant="primary" onClick={openCreate} className="gap-2"><Plus className="w-4 h-4" /> New event</Button>
        </div>

        <div className="flex gap-1.5">
          {[['', 'All'], ['PENDING', 'Pending approval'], ['APPROVED', 'Approved'], ['CANCELLED', 'Cancelled']].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1 rounded-full text-xs font-medium ${filter === k ? 'bg-teal-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{l}</button>
          ))}
        </div>

        {message && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center gap-2"><CheckCircle2 className="w-4 h-4" />{message}</div>}
        {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4" />{error}</div>}

        {loading ? <LoadingSpinner text="Loading events..." /> : events.length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">No events yet.</Card>
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="text-left px-4 py-3">Event</th><th className="text-left px-4 py-3">When</th>
                  <th className="text-left px-4 py-3">Host</th><th className="text-center px-4 py-3">Seats</th>
                  <th className="text-center px-4 py-3">Status</th><th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3"><div className="font-semibold text-slate-900">{e.title}</div><div className="text-[11px] text-slate-400">{EVENT_TYPES[e.type]}</div></td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{formatEventTime(e)}</td>
                    <td className="px-4 py-3 text-slate-600">{e.host?.name}</td>
                    <td className="px-4 py-3 text-center text-slate-600">{e.registeredCount}{e.capacity ? `/${e.capacity}` : ''}{e.waitlistCount ? ` (+${e.waitlistCount})` : ''}</td>
                    <td className="px-4 py-3 text-center"><span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${STATUS_STYLE[e.status]}`}>{e.status}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-3 text-slate-500">
                        {e.status === 'PENDING' && <button title="Approve" aria-label="Approve" onClick={() => setStatus(e.id, 'APPROVED')} className="text-emerald-600 hover:text-emerald-700"><Check className="w-4 h-4" /></button>}
                        <button title="Registrations" aria-label="Registrations" onClick={() => showRegs(e)} className="hover:text-teal-700"><Users className="w-4 h-4" /></button>
                        <button title="Edit" aria-label="Edit" onClick={() => openEdit(e)} className="hover:text-teal-700"><Pencil className="w-4 h-4" /></button>
                        <Link href={`/events/${e.id}`} target="_blank" aria-label="View" className="hover:text-teal-700"><ExternalLink className="w-4 h-4" /></Link>
                        {e.status !== 'CANCELLED' && <button title="Cancel event" aria-label="Cancel event" onClick={() => setStatus(e.id, 'CANCELLED')} className="hover:text-rose-600"><XCircle className="w-4 h-4" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        <Modal isOpen={modal} onClose={() => setModal(false)} title={editingId ? 'Edit event' : 'New event'} maxWidth="max-w-2xl">
          {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center gap-2"><AlertCircle className="w-4 h-4" />{formError}</div>}
          <form onSubmit={submit} className="space-y-4">
            <Field label="Title"><input required minLength={3} {...f('title')} /></Field>
            <Field label="Description"><textarea required minLength={10} rows={3} {...f('description')} /></Field>
            <Field label="Agenda"><textarea rows={3} {...f('agenda')} placeholder="One item per line" /></Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Type"><select {...f('type')}>{Object.entries(EVENT_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
              <Field label="Timezone"><input required {...f('timezone')} placeholder="Asia/Kolkata" /></Field>
              <Field label="Starts"><input type="datetime-local" required {...f('startsAt')} /></Field>
              <Field label="Ends"><input type="datetime-local" required {...f('endsAt')} /></Field>
              <Field label="Capacity (blank = unlimited)"><input type="number" min={1} {...f('capacity')} /></Field>
              <Field label="Condition tags (comma separated)"><input {...f('conditionTags')} placeholder="Diabetes, CKD" /></Field>
              <Field label="Location (meetups)"><input {...f('location')} /></Field>
              <Field label="Video link (shown to registered members)"><input type="url" {...f('meetingUrl')} placeholder="https://meet.jit.si/…" /></Field>
              <Field label="Recording URL (after event)"><input type="url" {...f('recordingUrl')} /></Field>
              <Field label="Image URL"><input {...f('imageUrl')} placeholder="https://… or /uploads/…" /></Field>
            </div>
            <Field label="Resources (shown after event)"><textarea rows={2} {...f('resources')} /></Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setModal(false)} disabled={saving}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" loading={saving}>{editingId ? 'Save changes' : 'Create event'}</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={!!regs} onClose={() => setRegs(null)} title={regs ? `Registrations: ${regs.event.title}` : ''}>
          {!regs?.list ? <LoadingSpinner text="Loading..." /> : regs.list.length === 0 ? (
            <p className="text-sm text-slate-500">No registrations yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {regs.list.map((r) => (
                <li key={r.id} className="py-2 flex justify-between">
                  <span>{r.user.name}</span>
                  <span className={`text-xs font-semibold ${r.status === 'WAITLISTED' ? 'text-amber-600' : 'text-emerald-600'}`}>{r.status}</span>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      </div>
    </AdminLayout>
  );
}
