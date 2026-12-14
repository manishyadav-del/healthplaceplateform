'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Shield,
  Lock,
  Download,
  AlertTriangle,
  Eye,
  UserX,
  VolumeX,
  KeyRound,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

const VISIBILITY_OPTIONS = [
  {
    value: 'PRIVATE',
    label: 'Private (Default)',
    description: 'Only you can view your profile. Other members cannot open your profile page.',
  },
  {
    value: 'MEMBERS_ONLY',
    label: 'Members Only',
    description: 'Signed-in HealthHub members can view your display name, bio, communities, and public posts.',
  },
  {
    value: 'PUBLIC',
    label: 'Public',
    description: 'Anyone can view your designated public profile fields. Private health records are never shown.',
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [visibility, setVisibility] = useState('PRIVATE');
  const [savingVisibility, setSavingVisibility] = useState(false);

  const [blockedUsers, setBlockedUsers] = useState([]);
  const [mutedCommunities, setMutedCommunities] = useState([]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const [downloading, setDownloading] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadSettings = useCallback(async (signal) => {
    setLoading(true);
    try {
      const [profRes, blockRes, muteRes] = await Promise.all([
        fetch('/api/profile', { cache: 'no-store', signal }),
        fetch('/api/community/block', { cache: 'no-store', signal }),
        fetch('/api/community/mute', { cache: 'no-store', signal }),
      ]);

      if (profRes.ok) {
        const p = await profRes.json();
        setVisibility(p.profile?.profileVisibility || 'PRIVATE');
      }
      if (blockRes.ok) {
        const b = await blockRes.json();
        setBlockedUsers(b.blockedUsers || []);
      }
      if (muteRes.ok) {
        const m = await muteRes.json();
        setMutedCommunities(m.mutedCommunities || []);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Settings load error:', err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadSettings(controller.signal);
    return () => controller.abort();
  }, [loadSettings]);

  const handleSaveVisibility = async (nextVis) => {
    setVisibility(nextVis);
    setSavingVisibility(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileVisibility: nextVis }),
      });
      if (res.ok) {
        addToast(`Profile visibility updated to ${nextVis}`);
      } else {
        addToast('Failed to update profile visibility', 'error');
      }
    } finally {
      setSavingVisibility(false);
    }
  };

  const handleUnblock = async (targetUserId) => {
    const res = await fetch(`/api/community/block?targetUserId=${encodeURIComponent(targetUserId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setBlockedUsers((prev) => prev.filter((u) => u.id !== targetUserId));
      addToast('Member unblocked');
    } else {
      addToast('Failed to unblock member', 'error');
    }
  };

  const handleUnmute = async (communityId) => {
    const res = await fetch(`/api/community/mute?communityId=${encodeURIComponent(communityId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setMutedCommunities((prev) => prev.filter((c) => c.id !== communityId));
      addToast('Community unmuted');
    } else {
      addToast('Failed to unmute community', 'error');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const d = await res.json();
      if (!res.ok) {
        setPasswordError(d.error || 'Failed to update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      addToast('Password updated successfully');
    } catch {
      setPasswordError('Network error while updating password.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleExportData = async () => {
    setDownloading(true);
    try {
      const [symRes, medRes, appRes, jourRes, goalRes] = await Promise.all([
        fetch('/api/journey/symptoms'),
        fetch('/api/journey/medicines'),
        fetch('/api/journey/appointments'),
        fetch('/api/journey/journal'),
        fetch('/api/journey/goals'),
      ]);

      const data = {
        exportedAt: new Date().toISOString(),
        platform: 'HealthHub Personal Health Platform',
        symptoms: symRes.ok ? (await symRes.json()).symptoms : [],
        medicines: medRes.ok ? (await medRes.json()).medicines : [],
        appointments: appRes.ok ? (await appRes.json()).appointments : [],
        journal: jourRes.ok ? (await jourRes.json()).entries : [],
        goals: goalRes.ok ? (await goalRes.json()).goals : [],
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `healthhub-records-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      addToast('Private health records exported');
    } catch {
      addToast('Failed to export records', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError('');
    setDeleting(true);
    try {
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: deletePassword,
          confirmation: deleteConfirmText,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setDeleteError(d.error || 'Account deletion failed.');
        return;
      }
      addToast('Account deleted');
      setDeleteOpen(false);
      router.push('/');
      router.refresh();
    } catch {
      setDeleteError('Network error while deleting account.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl text-[#17251E]">
        <div>
          <h1 className="text-2xl font-extrabold text-[#17251E] tracking-tight">
            Account, Privacy &amp; Safety Settings
          </h1>
          <p className="text-sm text-[#718078] mt-1">
            Control who can view your member profile, manage blocked users or muted communities, and secure your account.
          </p>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
          </div>
        ) : (
          <>
            {/* 1. Profile Visibility */}
            <Card className="p-6 space-y-4 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#124B35] flex items-center justify-center">
                  <Eye className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#17251E]">Profile Visibility</h2>
                  <p className="text-xs text-[#718078]">
                    Health records, symptoms, medicines, journal entries, and documents always remain private.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {VISIBILITY_OPTIONS.map((opt) => {
                  const selected = visibility === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#E8F5E9]/60 border-[#124B35]'
                          : 'bg-white border-[#E5ECE7] hover:border-[#124B35]/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="profileVisibility"
                        value={opt.value}
                        checked={selected}
                        disabled={savingVisibility}
                        onChange={() => handleSaveVisibility(opt.value)}
                        className="mt-0.5 accent-[#124B35]"
                      />
                      <div>
                        <div className="text-xs font-bold text-[#17251E]">{opt.label}</div>
                        <div className="text-xs text-[#5E7066] mt-0.5">{opt.description}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </Card>

            {/* 2. Blocked Users & Muted Communities */}
            <Card className="p-6 space-y-5 rounded-xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#124B35] flex items-center justify-center">
                    <Shield className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#17251E]">Blocked Members &amp; Muted Communities</h2>
                    <p className="text-xs text-[#718078]">
                      Blocking hides posts and prevents direct messages. Muting hides a community from your main feed.
                    </p>
                  </div>
                </div>
                <Link href="/community/settings" className="text-xs font-semibold text-[#124B35] hover:underline shrink-0">
                  Community Preferences →
                </Link>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#718078] flex items-center gap-1.5">
                  <UserX className="w-3.5 h-3.5" aria-hidden="true" /> Blocked Members ({blockedUsers.length})
                </h3>
                {blockedUsers.length === 0 ? (
                  <p className="text-xs text-[#718078] bg-[#F7F9F7] p-3 rounded-lg border border-[#E5ECE7]">
                    You have not blocked any members.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {blockedUsers.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-[#F7F9F7] border border-[#E5ECE7] text-xs"
                      >
                        <span className="font-semibold text-[#17251E]">{u.name}</span>
                        <Button size="sm" variant="outline" onClick={() => handleUnblock(u.id)}>
                          Unblock
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-2 border-t border-[#F0F5F2]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#718078] flex items-center gap-1.5">
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" /> Muted Communities ({mutedCommunities.length})
                </h3>
                {mutedCommunities.length === 0 ? (
                  <p className="text-xs text-[#718078] bg-[#F7F9F7] p-3 rounded-lg border border-[#E5ECE7]">
                    You have not muted any communities.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {mutedCommunities.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-[#F7F9F7] border border-[#E5ECE7] text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#17251E]">{c.name}</div>
                          <div className="text-[11px] text-[#718078]">{c.category}</div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => handleUnmute(c.id)}>
                          Unmute
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* 3. Account Security: Change Password */}
            <Card className="p-6 space-y-4 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#124B35] flex items-center justify-center">
                  <KeyRound className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#17251E]">Change Password</h2>
                  <p className="text-xs text-[#718078]">Verify your current password before setting a new one.</p>
                </div>
              </div>

              <form onSubmit={handlePasswordChange} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="current-pw" className="block text-xs font-semibold text-[#17251E] mb-1">
                      Current Password
                    </label>
                    <input
                      id="current-pw"
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E0] rounded-lg focus:outline-none focus:border-[#124B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-pw" className="block text-xs font-semibold text-[#17251E] mb-1">
                      New Password (8+ chars)
                    </label>
                    <input
                      id="new-pw"
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E0] rounded-lg focus:outline-none focus:border-[#124B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="confirm-pw" className="block text-xs font-semibold text-[#17251E] mb-1">
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-pw"
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E0] rounded-lg focus:outline-none focus:border-[#124B35]"
                    />
                  </div>
                </div>

                {passwordError && (
                  <p role="alert" className="text-xs text-[#D9534F]">{passwordError}</p>
                )}

                <Button type="submit" size="sm" disabled={changingPassword}>
                  {changingPassword ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            </Card>

            {/* 4. Data Export */}
            <Card className="p-6 space-y-4 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#124B35] flex items-center justify-center">
                  <Download className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#17251E]">Health Record Portability (Export)</h2>
                  <p className="text-xs text-[#718078]">Download a complete JSON copy of your personal vault.</p>
                </div>
              </div>
              <div>
                <Button variant="outline" size="sm" onClick={handleExportData} disabled={downloading}>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  {downloading ? 'Preparing Export...' : 'Export All Records (JSON)'}
                </Button>
              </div>
            </Card>

            {/* 5. Account Deletion */}
            <Card className="p-6 space-y-4 rounded-xl border-[#F5C2C0] bg-[#FEF8F8]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FDECEC] text-[#D9534F] flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#17251E]">Delete Account</h2>
                  <p className="text-xs text-[#718078]">
                    Permanently removes your account, private health records, and uploaded vault files.
                  </p>
                </div>
              </div>
              <div>
                <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Delete My Account
                </Button>
              </div>
            </Card>
          </>
        )}
      </div>

      <Modal isOpen={deleteOpen} onClose={() => setDeleteOpen(false)} title="Confirm Account Deletion">
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <div className="p-3 rounded-lg bg-[#FDECEC] border border-[#F5C2C0] text-xs text-[#B33935] flex items-start gap-2">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              This action is permanent and cannot be undone. All health measurements, symptoms, medications, journal entries, and medical documents will be permanently deleted.
            </span>
          </div>

          <div>
            <label htmlFor="delete-pw" className="block text-xs font-semibold text-[#17251E] mb-1">
              Enter your current password
            </label>
            <input
              id="delete-pw"
              type="password"
              required
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E0] rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="delete-confirm" className="block text-xs font-semibold text-[#17251E] mb-1">
              Type <strong>DELETE</strong> to confirm
            </label>
            <input
              id="delete-confirm"
              type="text"
              required
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full px-3 py-2 text-xs bg-white border border-[#DCE8E0] rounded-lg"
            />
          </div>

          {deleteError && (
            <p role="alert" className="text-xs text-[#D9534F]">{deleteError}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              disabled={deleting || deleteConfirmText !== 'DELETE'}
            >
              {deleting ? 'Deleting...' : 'Permanently Delete Account'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
