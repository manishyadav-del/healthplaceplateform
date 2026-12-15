'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Plus, Search, AlertCircle, CheckCircle2, Star, Eye, EyeOff, Pencil, Archive, Upload, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { CommunityIcon } from '@/components/community/CommunityIcon';
import { COMMUNITY_CATEGORIES } from '@/lib/community/safety';
import {
  COMMUNITY_ICON_KEYS,
  COMMUNITY_ACCENTS,
  DEFAULT_COMMUNITY_PAGE_SETTINGS,
  formatMemberCount,
} from '@/lib/community/directory';

const EMPTY_FORM = {
  name: '',
  slug: '',
  category: COMMUNITY_CATEGORIES[0],
  description: '',
  rules: '',
  icon: 'Users',
  iconUrl: '',
  accentColor: 'green',
  isPrivate: false,
  isActive: true,
  isFeatured: false,
  displayOrder: 0,
};

const inputCls =
  'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500';
const labelCls = 'block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1';

function Field({ label, hint, children }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
      {hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-teal-600" />
      {label}
    </label>
  );
}

async function uploadImage(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/admin/communities/upload', { method: 'POST', body: fd });
  const d = await res.json();
  if (!res.ok) throw new Error(d.error || 'Upload failed');
  return d.url;
}

function ImageField({ value, onChange, onError }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadImage(file));
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex gap-2">
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://… or /uploads/…"
        className={inputCls}
      />
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={pick} />
      <Button type="button" variant="outline" size="sm" loading={busy} onClick={() => ref.current?.click()} className="gap-1.5 shrink-0">
        <Upload className="w-3.5 h-3.5" /> Upload
      </Button>
    </div>
  );
}

/* ------------------------------ Communities tab ------------------------------ */

function CommunitiesTab({ flash, setError }) {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ status, limit: '100' });
      if (query.trim()) params.set('q', query.trim());
      const res = await fetch(`/api/admin/communities?${params}`, { cache: 'no-store' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to load communities');
      setCommunities(d.communities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query, status, setError]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const patch = async (id, fields, okMessage) => {
    const res = await fetch('/api/admin/communities', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...fields }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || 'Update failed');
      return false;
    }
    if (okMessage) flash(okMessage);
    load();
    return true;
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: communities.length + 1 });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      slug: c.slug,
      category: c.category,
      description: c.description,
      rules: c.rules || '',
      icon: c.icon || 'Users',
      iconUrl: c.iconUrl || '',
      accentColor: c.accentColor || 'green',
      isPrivate: c.isPrivate,
      isActive: c.isActive,
      isFeatured: c.isFeatured,
      displayOrder: c.displayOrder,
    });
    setFormError('');
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = { ...form, displayOrder: Number(form.displayOrder) || 0 };
      const res = await fetch('/api/admin/communities', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save community');
      setModalOpen(false);
      flash(editingId ? 'Community updated.' : 'Community created.');
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const archive = async (c) => {
    if (!window.confirm(`Archive "${c.name}"? It will be hidden from the public directory (members and posts are kept).`)) return;
    const res = await fetch(`/api/admin/communities?id=${encodeURIComponent(c.id)}`, { method: 'DELETE' });
    const d = await res.json();
    if (!res.ok) return setError(d.error || 'Archive failed');
    flash('Community archived.');
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex gap-2 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search communities…"
              className={`${inputCls} pl-9`}
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} w-36`}>
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Archived</option>
          </select>
        </div>
        <Button variant="primary" onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" /> Add Community
        </Button>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading communities..." />
      ) : communities.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">No communities match your filters.</Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="text-left px-4 py-3">Community</th>
                <th className="text-left px-4 py-3">Category</th>
                <th className="text-right px-4 py-3">Members</th>
                <th className="text-right px-4 py-3">Posts</th>
                <th className="text-center px-4 py-3 w-24">Order</th>
                <th className="text-center px-4 py-3">Featured</th>
                <th className="text-center px-4 py-3">Visible</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {communities.map((c) => (
                <tr key={c.id} className={c.isActive ? '' : 'opacity-60'}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <CommunityIcon community={c} size={36} />
                      <div>
                        <div className="font-semibold text-slate-900">{c.name}</div>
                        <div className="text-[11px] text-slate-400">/{c.slug}{c.isPrivate ? ' · private' : ''}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.category}</td>
                  <td className="px-4 py-3 text-right text-slate-600" title={`${c._count?.members || 0} members`}>
                    {formatMemberCount(c._count?.members)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{c._count?.posts || 0}</td>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      defaultValue={c.displayOrder}
                      key={`${c.id}-${c.displayOrder}`}
                      aria-label={`Display order for ${c.name}`}
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isInteger(v) && v >= 0 && v !== c.displayOrder) patch(c.id, { displayOrder: v });
                      }}
                      className="w-16 px-2 py-1 text-sm text-center border border-slate-300 rounded"
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => patch(c.id, { isFeatured: !c.isFeatured })}
                      aria-label={c.isFeatured ? 'Unfeature' : 'Feature'}
                      className={c.isFeatured ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400'}
                    >
                      <Star className="w-4 h-4" fill={c.isFeatured ? 'currentColor' : 'none'} />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => patch(c.id, { isActive: !c.isActive }, c.isActive ? 'Community hidden.' : 'Community visible.')}
                      aria-label={c.isActive ? 'Hide from directory' : 'Show in directory'}
                      className={c.isActive ? 'text-emerald-600' : 'text-slate-400'}
                    >
                      {c.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3 text-slate-500">
                      <Link href={`/communities/${c.slug}`} target="_blank" aria-label="View" className="hover:text-teal-700">
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                      <button type="button" onClick={() => openEdit(c)} aria-label="Edit" className="hover:text-teal-700">
                        <Pencil className="w-4 h-4" />
                      </button>
                      {c.isActive && (
                        <button type="button" onClick={() => archive(c)} aria-label="Archive" className="hover:text-rose-600">
                          <Archive className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Community' : 'Add Community'} maxWidth="max-w-2xl">
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Name">
              <input required minLength={3} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Heart, Blood, and Circulatory" />
            </Field>
            <Field label="URL slug" hint="Leave blank to generate from the name.">
              <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="heart-blood-circulatory" />
            </Field>
          </div>
          <Field label="Category">
            <input list="community-categories" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls} />
            <datalist id="community-categories">
              {COMMUNITY_CATEGORIES.map((c) => <option key={c} value={c} />)}
            </datalist>
          </Field>
          <Field label="Card description" hint="Shown on the directory card (10–1000 characters).">
            <textarea rows={3} required minLength={10} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Safety & moderation rules">
            <textarea rows={3} value={form.rules} onChange={(e) => setForm({ ...form, rules: e.target.value })} className={inputCls} />
          </Field>

          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center gap-3">
              <CommunityIcon community={form} size={52} />
              <p className="text-xs text-slate-500">Card emblem preview. An uploaded image overrides the icon.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Icon">
                <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className={inputCls}>
                  {COMMUNITY_ICON_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
              </Field>
              <Field label="Accent colour">
                <select value={form.accentColor} onChange={(e) => setForm({ ...form, accentColor: e.target.value })} className={inputCls}>
                  {Object.entries(COMMUNITY_ACCENTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Custom image (optional)">
              <ImageField value={form.iconUrl} onChange={(v) => setForm({ ...form, iconUrl: v })} onError={setFormError} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <Field label="Display order" hint="Lower numbers appear first. Featured communities always lead.">
              <input type="number" min={0} max={10000} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} className={inputCls} />
            </Field>
            <div className="space-y-2 pb-1">
              <Toggle checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} label="Visible in directory" />
              <Toggle checked={form.isFeatured} onChange={(v) => setForm({ ...form, isFeatured: v })} label="Featured" />
              <Toggle checked={form.isPrivate} onChange={(v) => setForm({ ...form, isPrivate: v })} label="Private community" />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)} disabled={saving}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" loading={saving}>{editingId ? 'Save changes' : 'Create community'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ------------------------------ Page content tab ------------------------------ */

function PageContentTab({ flash, setError }) {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/community-page', { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Failed to load settings');
        setSettings(d.settings);
      })
      .catch((err) => setError(err.message));
  }, [setError]);

  if (!settings) return <LoadingSpinner text="Loading page content..." />;

  const set = (key) => (e) => setSettings({ ...settings, [key]: e.target.value });
  const text = (key, props = {}) => (
    <input value={settings[key] ?? ''} onChange={set(key)} className={inputCls} {...props} />
  );

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/community-page', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settings, initialVisibleCount: Number(settings.initialVisibleCount) || 6 }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save');
      setSettings(d.settings);
      flash('Page content saved. Changes appear on the public page within a minute.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6 max-w-3xl">
      <Card className="p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Hero banner</h3>
        <Field label="Title">{text('heroTitle')}</Field>
        <Field label="Subtitle">
          <textarea rows={3} value={settings.heroSubtitle} onChange={set('heroSubtitle')} className={inputCls} />
        </Field>
        <Field label="Hero image (optional)" hint="Replaces the default illustration on the right of the banner.">
          <ImageField value={settings.heroImageUrl} onChange={(v) => setSettings({ ...settings, heroImageUrl: v })} onError={setError} />
        </Field>
      </Card>

      <Card className="p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Search & cards</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Search heading">{text('searchHeading')}</Field>
          <Field label="Search placeholder">{text('searchPlaceholder')}</Field>
          <Field label="Join button label">{text('joinLabel')}</Field>
          <Field label="Joined button label">{text('joinedLabel')}</Field>
          <Field label="“View all” link label">{text('viewAllLabel')}</Field>
          <Field label="“Show fewer” link label">{text('showFewerLabel')}</Field>
          <Field label="Cards shown before “View all”">
            <input type="number" min={1} max={60} value={settings.initialVisibleCount} onChange={set('initialVisibleCount')} className={inputCls} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-6">
          <Toggle checked={settings.showMemberCount} onChange={(v) => setSettings({ ...settings, showMemberCount: v })} label="Show member counts on cards" />
          <Toggle checked={settings.showCategoryFilters} onChange={(v) => setSettings({ ...settings, showCategoryFilters: v })} label="Show category filter pills" />
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Bottom call-to-action</h3>
        <Field label="Text">
          <textarea rows={2} value={settings.ctaText} onChange={set('ctaText')} className={inputCls} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Button label (visitors)">{text('ctaButtonLabel')}</Field>
          <Field label="Button link (visitors)">{text('ctaButtonHref')}</Field>
          <Field label="Button label (signed-in members)">{text('ctaMemberButtonLabel')}</Field>
          <Field label="Button link (signed-in members)">{text('ctaMemberButtonHref')}</Field>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" loading={saving}>Save page content</Button>
        <Button type="button" variant="outline" onClick={() => setSettings({ ...DEFAULT_COMMUNITY_PAGE_SETTINGS })}>Reset to defaults</Button>
        <Link href="/communities" target="_blank" className="text-sm font-semibold text-teal-600 hover:text-teal-700 ml-auto">
          Preview page →
        </Link>
      </div>
    </form>
  );
}

/* ----------------------------------- Page ----------------------------------- */

export default function AdminCommunitiesPage() {
  const [tab, setTab] = useState('communities');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const flash = useCallback((m) => {
    setError('');
    setMessage(m);
    setTimeout(() => setMessage(''), 4000);
  }, []);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Community Directory</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage every community card and all text on the public “Find Your Community” page.
          </p>
        </div>

        <div className="flex gap-1 border-b border-slate-200" role="tablist">
          {[['communities', 'Communities'], ['page', 'Page content']].map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px ${
                tab === key ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {message && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> <span className="flex-1">{error}</span>
            <button onClick={() => setError('')} className="text-xs underline">Dismiss</button>
          </div>
        )}

        {tab === 'communities' ? (
          <CommunitiesTab flash={flash} setError={setError} />
        ) : (
          <PageContentTab flash={flash} setError={setError} />
        )}
      </div>
    </AdminLayout>
  );
}
