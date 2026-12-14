'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { HeartPulse, Plus, Lock, Eye, Trash2, ArrowRight } from 'lucide-react';

export default function MyConditionsPage() {
  const { addToast } = useToast();
  const [userConditions, setUserConditions] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedConditionId, setSelectedConditionId] = useState('');
  const [diagnosedYear, setDiagnosedYear] = useState('');
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async (signal) => {
    setLoading(true);
    try {
      const [mineRes, catRes] = await Promise.all([
        fetch('/api/journey/conditions', { cache: 'no-store', signal }),
        fetch('/api/conditions?limit=50', { signal }),
      ]);
      if (mineRes.ok) {
        const m = await mineRes.json();
        setUserConditions(m.conditions || []);
      }
      if (catRes.ok) {
        const c = await catRes.json();
        const list = c.conditions || [];
        setCatalog(list);
        if (list.length > 0 && !selectedConditionId) {
          setSelectedConditionId(list[0].id);
        }
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Load conditions error:', err);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedConditionId]);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!selectedConditionId || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/journey/conditions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conditionId: selectedConditionId,
          diagnosedYear: diagnosedYear ? parseInt(diagnosedYear, 10) : null,
          status: status.trim() || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        addToast(d.error || 'Could not add condition', 'error');
        return;
      }
      setUserConditions((prev) => [d.condition, ...prev]);
      setDiagnosedYear('');
      setStatus('');
      addToast('Condition added privately to My Health');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleShare = async (item) => {
    const nextShare = !item.isPublicOnProfile;
    const res = await fetch(`/api/journey/conditions/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublicOnProfile: nextShare }),
    });
    if (res.ok) {
      const d = await res.json();
      setUserConditions((prev) => prev.map((c) => (c.id === item.id ? d.condition : c)));
      addToast(
        nextShare
          ? 'Condition shared on your visible profile'
          : 'Condition set back to private'
      );
    } else {
      addToast('Failed to update sharing setting', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/journey/conditions/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setUserConditions((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        addToast('Condition removed');
        setDeleteTarget(null);
      } else {
        addToast('Failed to remove condition', 'error');
      }
    } finally {
      setDeleting(false);
    }
  };

  const addedIds = new Set(userConditions.map((uc) => uc.conditionId));
  const availableToAdd = catalog.filter((c) => !addedIds.has(c.id));

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl text-[#17251E]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#17251E] flex items-center gap-2">
              <HeartPulse className="w-6 h-6 text-[#124B35]" aria-hidden="true" />
              <span>My Health Conditions</span>
            </h1>
            <p className="text-sm text-[#718078] mt-1">
              Newly added conditions remain private by default. You decide if any condition appears on your profile.
            </p>
          </div>
          <Link href="/conditions">
            <Button variant="outline" size="sm">
              Browse Directory <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        {/* Add Condition Form */}
        <Card className="p-5 rounded-xl">
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="cond-select" className="block text-xs font-semibold text-[#17251E] mb-1">
                  Condition
                </label>
                <select
                  id="cond-select"
                  value={selectedConditionId}
                  onChange={(e) => setSelectedConditionId(e.target.value)}
                  disabled={availableToAdd.length === 0}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E0] rounded-lg focus:outline-none focus:border-[#124B35]"
                >
                  {availableToAdd.length === 0 ? (
                    <option value="">All catalog conditions added</option>
                  ) : (
                    availableToAdd.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.category})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="cond-year" className="block text-xs font-semibold text-[#17251E] mb-1">
                  Diagnosed Year (optional, private)
                </label>
                <input
                  id="cond-year"
                  type="number"
                  min={1900}
                  max={new Date().getFullYear()}
                  value={diagnosedYear}
                  onChange={(e) => setDiagnosedYear(e.target.value)}
                  placeholder="e.g., 2022"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E0] rounded-lg focus:outline-none focus:border-[#124B35]"
                />
              </div>
              <div>
                <label htmlFor="cond-status" className="block text-xs font-semibold text-[#17251E] mb-1">
                  Status (optional, private)
                </label>
                <input
                  id="cond-status"
                  type="text"
                  maxLength={40}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  placeholder="e.g., Managing, In remission"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E0] rounded-lg focus:outline-none focus:border-[#124B35]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[#5E7066]">
                <Lock className="w-3.5 h-3.5 text-[#1D7650]" aria-hidden="true" />
                Added privately by default — never auto-shared.
              </span>
              <Button type="submit" size="sm" disabled={submitting || availableToAdd.length === 0}>
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                {submitting ? 'Saving...' : 'Add Condition'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Saved Conditions List */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : userConditions.length === 0 ? (
          <EmptyState
            icon={HeartPulse}
            title="No conditions added yet"
            description="Add a health condition above to access quick links to related resources and optionally share on your profile."
          />
        ) : (
          <div className="space-y-3">
            {userConditions.map((item) => (
              <Card key={item.id} className="rounded-xl">
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/conditions/${item.condition.slug}`}
                        className="text-base font-bold text-[#17251E] hover:text-[#124B35]"
                      >
                        {item.condition.name}
                      </Link>
                      <Badge variant="primary">{item.condition.category}</Badge>
                      <Badge variant={item.isPublicOnProfile ? 'success' : 'neutral'}>
                        {item.isPublicOnProfile ? 'Shared on Profile' : 'Private'}
                      </Badge>
                    </div>
                    <div className="text-xs text-[#718078] flex flex-wrap gap-3">
                      {item.diagnosedYear && <span>Diagnosed: {item.diagnosedYear} (private)</span>}
                      {item.status && <span>Status: {item.status} (private)</span>}
                      {!item.diagnosedYear && !item.status && (
                        <span>Personal tracking record</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant={item.isPublicOnProfile ? 'outline' : 'primary'}
                      onClick={() => handleToggleShare(item)}
                    >
                      {item.isPublicOnProfile ? (
                        <>
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Make Private
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" /> Share on Profile
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Remove ${item.condition.name}`}
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="w-4 h-4 text-[#D9534F]" aria-hidden="true" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Condition"
        message={`Remove ${deleteTarget?.condition?.name || 'this condition'} from My Health? If it was shared on your profile, it will immediately stop appearing.`}
        confirmLabel="Remove"
      />
    </DashboardLayout>
  );
}
