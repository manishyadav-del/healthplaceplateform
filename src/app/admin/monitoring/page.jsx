'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  Activity,
  Database,
  AlertTriangle,
  Server,
  Clock,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export default function AdminMonitoringPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadMonitoring = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch('/api/admin/monitoring', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setData(json.monitoring);
      }
    } catch {
      // Handled gracefully in UI
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMonitoring();
    const timer = setInterval(() => loadMonitoring(false), 15000);
    return () => clearInterval(timer);
  }, [loadMonitoring]);

  async function handleAcknowledge(alertId) {
    const res = await fetch('/api/admin/monitoring', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'acknowledge', alertId }),
    });
    if (res.ok) {
      loadMonitoring(true);
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <LoadingSpinner text="Loading system observability metrics..." />
      </AdminLayout>
    );
  }

  const req = data?.requests || {};
  const db = data?.database || {};
  const alerts = data?.alerts || [];
  const errors = data?.recentErrors || [];
  const slowest = data?.slowestEndpoints || [];

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              System Monitoring & Observability
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Real-time application health, API latency, PostgreSQL telemetry, and redacted operational alerts.
            </p>
          </div>
          <Button
            onClick={() => loadMonitoring(true)}
            disabled={refreshing}
            className="flex items-center gap-2 self-start"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Metrics'}</span>
          </Button>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">App Status</span>
              <Server className="w-4 h-4 text-teal-600" />
            </div>
            <p className="text-xl font-bold text-slate-900 mt-1 capitalize">
              {data?.status || 'unknown'}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Uptime: {data?.uptimeSeconds ?? 0}s
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">API Volume</span>
              <Activity className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">{req.total ?? 0}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Slow (&ge;{data?.thresholds?.slowApiMs || 500}ms): {req.slowRequests ?? 0}
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">5xx Error Rate</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">{req.errorRatePercent ?? 0}%</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              5xx: {req.errors5xx ?? 0} | 4xx: {req.errors4xx ?? 0}
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Avg Latency</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">{req.avgResponseTimeMs ?? 0} ms</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Timeouts: {req.timeouts ?? 0}
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase">PostgreSQL</span>
              <Database className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-1.5">
              {db.connected ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Connected</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>Unavailable</span>
                </>
              )}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Ping: {db.pingMs ?? '-'}ms | Pool: {db.activeConnections ?? '-'}
            </p>
          </Card>
        </div>

        {/* Alerts & Incidents */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Active & Recent Alerts ({alerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {alerts.length === 0 ? (
              <p className="text-sm text-slate-500">No operational alerts triggered.</p>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            alert.severity === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-800'
                              : alert.severity === 'HIGH'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {alert.severity}
                        </span>
                        <span className="font-semibold text-sm text-slate-900">{alert.title}</span>
                        <span className="text-xs text-slate-500">({alert.count}x)</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          {alert.recoveryStatus}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">Trigger: {alert.trigger}</p>
                      <p className="text-[11px] text-slate-500">
                        Escalation: {alert.escalation}
                      </p>
                    </div>
                    {alert.status === 'ACTIVE' && alert.recoveryStatus !== 'ACKNOWLEDGED' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAcknowledge(alert.id)}
                      >
                        Acknowledge
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Slowest Endpoints & Database Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold text-slate-900">
                Slowest API Endpoints
              </CardTitle>
            </CardHeader>
            <CardContent>
              {slowest.length === 0 ? (
                <p className="text-sm text-slate-500">No instrumented API traffic recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3">Endpoint</th>
                        <th className="py-2 pr-3">Hits</th>
                        <th className="py-2 pr-3">Avg</th>
                        <th className="py-2 pr-3">Max</th>
                        <th className="py-2">5xx</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slowest.map((ep) => (
                        <tr key={`${ep.method}:${ep.route}`} className="border-b border-slate-100">
                          <td className="py-2 pr-3 font-mono text-slate-800">
                            {ep.method} {ep.route}
                          </td>
                          <td className="py-2 pr-3">{ep.count}</td>
                          <td className="py-2 pr-3">{ep.avgDurationMs}ms</td>
                          <td className="py-2 pr-3">{ep.maxDurationMs}ms</td>
                          <td className="py-2">{ep.errors5xx}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold text-slate-900">
                Database Telemetry (Prisma + PostgreSQL)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Total Queries</div>
                  <div className="text-lg font-bold text-slate-900">{db.totalQueries ?? 0}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Slow Queries</div>
                  <div className="text-lg font-bold text-amber-600">{db.slowQueries ?? 0}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Query Errors</div>
                  <div className="text-lg font-bold text-rose-600">{db.queryErrors ?? 0}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Avg / Max</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {db.avgQueryMs ?? 0} / {db.maxQueryMs ?? 0}ms
                  </div>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2">
                  Recent Slow Query Signatures (Parameters Omitted)
                </h4>
                {!db.recentSlowQueries?.length ? (
                  <p className="text-xs text-slate-500">
                    No queries exceeded {data?.thresholds?.slowDbQueryMs || 200}ms.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {db.recentSlowQueries.slice(0, 8).map((q, idx) => (
                      <li
                        key={`${q.operation}-${idx}`}
                        className="flex justify-between p-2 rounded bg-slate-50 border border-slate-100 font-mono"
                      >
                        <span className="truncate pr-2">{q.operation}</span>
                        <span className="text-amber-700 font-semibold">{q.durationMs}ms</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Grouped Application Errors */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold text-slate-900">
              Recent Grouped Application Errors ({errors.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {errors.length === 0 ? (
              <p className="text-sm text-slate-500">No application errors recorded in current runtime.</p>
            ) : (
              <div className="space-y-2.5">
                {errors.map((err) => (
                  <div
                    key={err.fingerprint}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-bold text-rose-700">
                        {err.name}: {err.message}
                      </span>
                      <span className="font-mono text-slate-500">
                        {err.count}x | {err.source} | {err.module}
                      </span>
                    </div>
                    <div className="text-slate-500 font-mono flex flex-wrap gap-3">
                      {err.route && <span>Route: {err.route}</span>}
                      {err.lastCorrelationId && <span>CorrelationID: {err.lastCorrelationId}</span>}
                      <span>Last seen: {err.lastSeen}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
