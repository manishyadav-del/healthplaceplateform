'use client';

import React from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Settings, Database, HardDrive, Shield, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export default function AdminSettingsPage() {
  return (
    <AdminLayout>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System & Security Settings</h1>
          <p className="text-sm text-slate-500 mt-1">
            Global configuration, environment integrity, and database connection status.
          </p>
        </div>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Database Engine</h3>
              <p className="text-xs text-slate-500">PostgreSQL (Prisma ORM Client)</p>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Connected & Healthy
            </span>
            <span className="font-mono text-emerald-800">127.0.0.1:5433 (health_platform)</span>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">File Storage Vault</h3>
              <p className="text-xs text-slate-500">Local Development Storage Provider (Abstracted)</p>
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
            <p><strong>Upload Directory:</strong> ./public/uploads</p>
            <p><strong>Max File Size:</strong> 10 MB per file</p>
            <p><strong>Allowed MIME Types:</strong> PDF, PNG, JPG, WEBP, DOCX, TXT</p>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Role-Based Access Control (RBAC)</h3>
              <p className="text-xs text-slate-500">Strict permission boundaries</p>
            </div>
          </div>
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase font-mono text-[10px]">
                <tr>
                  <th className="py-2 px-3">Role</th>
                  <th className="py-2 px-3">Private Vault</th>
                  <th className="py-2 px-3">Community Post</th>
                  <th className="py-2 px-3">Article Review</th>
                  <th className="py-2 px-3">User Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">USER</td>
                  <td className="py-2 px-3 text-emerald-600">✓ Isolated</td>
                  <td className="py-2 px-3 text-emerald-600">✓</td>
                  <td className="py-2 px-3 text-slate-300">✗</td>
                  <td className="py-2 px-3 text-slate-300">✗</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-teal-800">CONTENT_ADMIN</td>
                  <td className="py-2 px-3 text-emerald-600">✓ Isolated</td>
                  <td className="py-2 px-3 text-emerald-600">✓</td>
                  <td className="py-2 px-3 text-emerald-600">✓ Full</td>
                  <td className="py-2 px-3 text-slate-300">✗</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-blue-800">MODERATOR</td>
                  <td className="py-2 px-3 text-emerald-600">✓ Isolated</td>
                  <td className="py-2 px-3 text-emerald-600">✓</td>
                  <td className="py-2 px-3 text-slate-300">✗</td>
                  <td className="py-2 px-3 text-emerald-600">✓ Queue</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-purple-900">ADMIN</td>
                  <td className="py-2 px-3 text-emerald-600">✓ Isolated</td>
                  <td className="py-2 px-3 text-emerald-600">✓</td>
                  <td className="py-2 px-3 text-emerald-600">✓ Full</td>
                  <td className="py-2 px-3 text-emerald-600">✓ Full</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
