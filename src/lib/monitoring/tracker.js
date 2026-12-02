import crypto from 'node:crypto';
import { getCorrelationId } from './context.js';
import { logger } from './logger.js';
import { getMonitoringState } from './metrics.js';
import { redactData, serializeSafeError } from './redact.js';

const ALERT_COOLDOWN_MS = Number(process.env.ALERT_COOLDOWN_MS || 5 * 60 * 1000);
const ELEVATED_ERROR_RATE_THRESHOLD = Number(process.env.ALERT_ERROR_RATE_PERCENT || 10);

function buildFingerprint(name, message, module, route) {
  return crypto
    .createHash('sha256')
    .update(`${name}:${message}:${module || 'app'}:${route || 'unknown'}`)
    .digest('hex')
    .slice(0, 16);
}

/**
 * Triggers a deduplicated operational alert without PHI.
 */
export function triggerAlert({
  key,
  severity = 'HIGH',
  title,
  trigger,
  escalation = 'Investigate logs and readiness probe within 15 minutes.',
  correlationId = getCorrelationId(),
}) {
  const state = getMonitoringState();
  const now = Date.now();
  const existing = state.alerts.get(key);

  if (existing && existing.status === 'ACTIVE') {
    const elapsed = now - new Date(existing.lastTriggeredAt).getTime();
    existing.count += 1;
    existing.lastTriggeredAt = new Date(now).toISOString();
    if (correlationId) existing.correlationId = correlationId;

    // Deduplicate: do not re-dispatch within cooldown window
    if (elapsed < ALERT_COOLDOWN_MS) {
      return { alert: existing, deduplicated: true };
    }
  }

  const alertRecord = {
    id: existing?.id || crypto.randomUUID(),
    key,
    severity,
    title,
    trigger,
    status: 'ACTIVE',
    recoveryStatus: 'UNRESOLVED',
    count: existing ? existing.count : 1,
    firstTriggeredAt: existing?.firstTriggeredAt || new Date(now).toISOString(),
    lastTriggeredAt: new Date(now).toISOString(),
    escalation,
    acknowledgedAt: null,
    acknowledgedBy: null,
    correlationId: correlationId || null,
  };

  if (state.alerts.size >= 100 && !existing) {
    const oldestKey = state.alerts.keys().next().value;
    state.alerts.delete(oldestKey);
  }
  state.alerts.set(key, alertRecord);

  logger.warn('alert.triggered', {
    module: 'alerting',
    correlationId,
    context: {
      alertKey: key,
      severity,
      title,
      trigger,
      count: alertRecord.count,
    },
  });

  // Optional external webhook forwarding (strictly non-PHI operational metadata)
  const webhookUrl = process.env.MONITORING_ALERT_WEBHOOK_URL;
  if (webhookUrl) {
    fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service: 'personal-health-platform',
        environment: process.env.NODE_ENV || 'development',
        severity: alertRecord.severity,
        title: alertRecord.title,
        trigger: alertRecord.trigger,
        correlationId: alertRecord.correlationId,
        timestamp: alertRecord.lastTriggeredAt,
      }),
    }).catch(() => {});
  }

  return { alert: alertRecord, deduplicated: false };
}

export function resolveAlert(key) {
  const state = getMonitoringState();
  const alert = state.alerts.get(key);
  if (!alert || alert.status === 'RESOLVED') return null;

  alert.status = 'RESOLVED';
  alert.recoveryStatus = 'RECOVERED';
  alert.resolvedAt = new Date().toISOString();
  logger.info('alert.resolved', {
    module: 'alerting',
    context: { alertKey: key, title: alert.title },
  });
  return alert;
}

export function acknowledgeAlert(id, adminUserId) {
  const state = getMonitoringState();
  for (const alert of state.alerts.values()) {
    if (alert.id === id) {
      alert.acknowledgedAt = new Date().toISOString();
      alert.acknowledgedBy = adminUserId;
      if (alert.status === 'ACTIVE') {
        alert.recoveryStatus = 'ACKNOWLEDGED';
      }
      return alert;
    }
  }
  return null;
}

/**
 * Captures, groups, and logs exceptions safely without PHI.
 */
export function captureException(err, options = {}) {
  const {
    module = 'app',
    route = null,
    event = 'unhandled_exception',
    source = 'server',
    severity = 'ERROR',
    context = {},
  } = options;

  const correlationId = options.correlationId || getCorrelationId();
  const safeErr = serializeSafeError(err) || { name: 'Error', message: 'Unknown error' };
  const fingerprint = buildFingerprint(safeErr.name, safeErr.message, module, route);
  const state = getMonitoringState();
  const nowIso = new Date().toISOString();

  const existing = state.errors.get(fingerprint);
  if (existing) {
    existing.count += 1;
    existing.lastSeen = nowIso;
    existing.lastCorrelationId = correlationId || existing.lastCorrelationId;
  } else {
    if (state.errors.size >= 200) {
      const oldestKey = state.errors.keys().next().value;
      state.errors.delete(oldestKey);
    }
    state.errors.set(fingerprint, {
      fingerprint,
      name: safeErr.name,
      message: safeErr.message,
      code: safeErr.code || null,
      module,
      route,
      source,
      environment: process.env.NODE_ENV || 'development',
      release: process.env.APP_RELEASE || '1.0.0',
      count: 1,
      firstSeen: nowIso,
      lastSeen: nowIso,
      lastCorrelationId: correlationId || null,
      safeStack: safeErr.stack || null,
    });
  }

  const logFn = severity === 'FATAL' ? logger.fatal : logger.error;
  logFn(event, {
    module,
    correlationId,
    error: err,
    context: redactData({ route, source, fingerprint, ...context }),
  });

  // Evaluate alert triggers
  if (severity === 'FATAL' || source === 'process') {
    triggerAlert({
      key: `critical:${fingerprint}`,
      severity: 'CRITICAL',
      title: `Critical server exception in ${module}`,
      trigger: `${safeErr.name}: ${safeErr.message}`,
      escalation: 'Page on-call SRE immediately.',
      correlationId,
    });
  } else if (module === 'database' || String(safeErr.code || '').startsWith('P1')) {
    triggerAlert({
      key: 'db:connectivity',
      severity: 'CRITICAL',
      title: 'Database connectivity or query failure',
      trigger: `${safeErr.name} (${safeErr.code || 'DB_ERR'})`,
      escalation: 'Check PostgreSQL availability and connection pool immediately.',
      correlationId,
    });
  } else if (module === 'storage') {
    triggerAlert({
      key: 'storage:failure',
      severity: 'HIGH',
      title: 'Private Document Vault storage failure',
      trigger: safeErr.message,
      escalation: 'Verify storage/private_vault filesystem permissions and disk space.',
      correlationId,
    });
  }

  // Check elevated 5xx error rate across recent traffic
  const total = state.requests.total;
  if (total >= 10) {
    const rate = (state.requests.errors5xx / total) * 100;
    if (rate >= ELEVATED_ERROR_RATE_THRESHOLD) {
      triggerAlert({
        key: 'api:elevated_error_rate',
        severity: 'HIGH',
        title: 'Elevated API 5xx error rate detected',
        trigger: `5xx error rate is ${rate.toFixed(1)}% (${state.requests.errors5xx}/${total})`,
        escalation: 'Inspect recent server exceptions and failing endpoints.',
        correlationId,
      });
    }
  }

  return fingerprint;
}
