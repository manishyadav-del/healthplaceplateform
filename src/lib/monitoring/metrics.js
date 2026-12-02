const globalForMonitoring = globalThis;

const SLOW_API_THRESHOLD_MS = Number(process.env.SLOW_API_THRESHOLD_MS || 500);
const SLOW_DB_QUERY_MS = Number(process.env.SLOW_DB_QUERY_MS || 200);

function createInitialState() {
  return {
    startedAt: new Date().toISOString(),
    requests: {
      total: 0,
      errors5xx: 0,
      errors4xx: 0,
      slowRequests: 0,
      timeouts: 0,
      totalDurationMs: 0,
    },
    endpoints: new Map(),
    database: {
      totalQueries: 0,
      slowQueries: 0,
      queryErrors: 0,
      totalDurationMs: 0,
      maxQueryMs: 0,
      recentSlowQueries: [],
      lastErrorAt: null,
    },
    errors: new Map(),
    alerts: new Map(),
  };
}

export function getMonitoringState() {
  if (!globalForMonitoring.__healthMonitoringState) {
    globalForMonitoring.__healthMonitoringState = createInitialState();
  }
  return globalForMonitoring.__healthMonitoringState;
}

export function recordApiMetric({ route, method, status, durationMs, timedOut = false }) {
  const state = getMonitoringState();
  const is5xx = status >= 500;
  const is4xx = status >= 400 && status < 500;
  const isSlow = durationMs >= SLOW_API_THRESHOLD_MS;

  state.requests.total += 1;
  if (is5xx) state.requests.errors5xx += 1;
  if (is4xx) state.requests.errors4xx += 1;
  if (isSlow) state.requests.slowRequests += 1;
  if (timedOut) state.requests.timeouts += 1;
  state.requests.totalDurationMs += durationMs;

  const key = `${method} ${route}`;
  let ep = state.endpoints.get(key);
  if (!ep) {
    if (state.endpoints.size >= 250) {
      const oldestKey = state.endpoints.keys().next().value;
      state.endpoints.delete(oldestKey);
    }
    ep = {
      route,
      method,
      count: 0,
      errors5xx: 0,
      errors4xx: 0,
      slowCount: 0,
      timeoutCount: 0,
      totalDurationMs: 0,
      maxDurationMs: 0,
      lastStatus: status,
      lastAt: new Date().toISOString(),
      statusCodes: {},
    };
    state.endpoints.set(key, ep);
  }

  ep.count += 1;
  if (is5xx) ep.errors5xx += 1;
  if (is4xx) ep.errors4xx += 1;
  if (isSlow) ep.slowCount += 1;
  if (timedOut) ep.timeoutCount += 1;
  ep.totalDurationMs += durationMs;
  if (durationMs > ep.maxDurationMs) ep.maxDurationMs = durationMs;
  ep.lastStatus = status;
  ep.lastAt = new Date().toISOString();
  ep.statusCodes[status] = (ep.statusCodes[status] || 0) + 1;
}

/**
 * Records Prisma query duration/errors without ever storing SQL parameter values.
 */
export function recordDbQuery({ operation = 'query', durationMs = 0, error = false }) {
  const state = getMonitoringState();
  state.database.totalQueries += 1;
  state.database.totalDurationMs += durationMs;
  if (durationMs > state.database.maxQueryMs) {
    state.database.maxQueryMs = durationMs;
  }

  if (error) {
    state.database.queryErrors += 1;
    state.database.lastErrorAt = new Date().toISOString();
  }

  if (durationMs >= SLOW_DB_QUERY_MS) {
    state.database.slowQueries += 1;
    state.database.recentSlowQueries.unshift({
      operation: String(operation).slice(0, 120),
      durationMs,
      timestamp: new Date().toISOString(),
    });
    if (state.database.recentSlowQueries.length > 25) {
      state.database.recentSlowQueries.length = 25;
    }
  }
}

export function getMonitoringSnapshot() {
  const state = getMonitoringState();
  const totalReq = state.requests.total;
  const avgResponseTimeMs = totalReq > 0 ? Math.round(state.requests.totalDurationMs / totalReq) : 0;
  const errorRatePercent =
    totalReq > 0 ? Number(((state.requests.errors5xx / totalReq) * 100).toFixed(2)) : 0;

  const endpoints = Array.from(state.endpoints.values()).map((ep) => ({
    ...ep,
    avgDurationMs: ep.count > 0 ? Math.round(ep.totalDurationMs / ep.count) : 0,
    errorRatePercent: ep.count > 0 ? Number(((ep.errors5xx / ep.count) * 100).toFixed(2)) : 0,
  }));

  const slowestEndpoints = [...endpoints]
    .sort((a, b) => b.avgDurationMs - a.avgDurationMs)
    .slice(0, 10);

  const recentErrors = Array.from(state.errors.values())
    .sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen))
    .slice(0, 30);

  const alerts = Array.from(state.alerts.values()).sort(
    (a, b) => new Date(b.lastTriggeredAt) - new Date(a.lastTriggeredAt)
  );

  const avgQueryMs =
    state.database.totalQueries > 0
      ? Math.round(state.database.totalDurationMs / state.database.totalQueries)
      : 0;

  return {
    startedAt: state.startedAt,
    uptimeSeconds: Math.floor((Date.now() - new Date(state.startedAt).getTime()) / 1000),
    thresholds: {
      slowApiMs: SLOW_API_THRESHOLD_MS,
      slowDbQueryMs: SLOW_DB_QUERY_MS,
    },
    requests: {
      ...state.requests,
      avgResponseTimeMs,
      errorRatePercent,
    },
    slowestEndpoints,
    endpoints,
    database: {
      totalQueries: state.database.totalQueries,
      slowQueries: state.database.slowQueries,
      queryErrors: state.database.queryErrors,
      avgQueryMs,
      maxQueryMs: state.database.maxQueryMs,
      lastErrorAt: state.database.lastErrorAt,
      recentSlowQueries: state.database.recentSlowQueries,
    },
    recentErrors,
    alerts,
  };
}
