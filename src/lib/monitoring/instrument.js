import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { runWithCorrelation } from './context.js';
import { logger } from './logger.js';
import { recordApiMetric } from './metrics.js';
import { captureException, triggerAlert } from './tracker.js';

const SLOW_API_THRESHOLD_MS = Number(process.env.SLOW_API_THRESHOLD_MS || 500);
const ABNORMAL_RESPONSE_MS = Number(process.env.ABNORMAL_RESPONSE_MS || 3000);

/**
 * Wraps an App Router API handler with correlation IDs, duration timing,
 * structured request logging, performance metrics, and safe error tracking.
 */
export function withMonitoring(handler, { module = 'api', route = 'unknown' } = {}) {
  return async function monitoredHandler(request, routeContext) {
    const incomingId =
      request.headers.get('x-correlation-id') || request.headers.get('x-request-id');
    const correlationId = incomingId && incomingId.length <= 64 ? incomingId : crypto.randomUUID();
    const method = request.method || 'GET';
    const startTime = Date.now();

    return runWithCorrelation({ correlationId, module, route, method }, async () => {
      try {
        const response = await handler(request, routeContext);
        const durationMs = Date.now() - startTime;
        const status = response?.status ?? 200;

        recordApiMetric({ route, method, status, durationMs });

        if (durationMs >= ABNORMAL_RESPONSE_MS) {
          triggerAlert({
            key: `slow:${method}:${route}`,
            severity: 'MEDIUM',
            title: `Abnormal API response latency on ${method} ${route}`,
            trigger: `Response time reached ${durationMs}ms (threshold ${ABNORMAL_RESPONSE_MS}ms)`,
            escalation: 'Review database queries and endpoint workload.',
            correlationId,
          });
        }

        if (durationMs >= SLOW_API_THRESHOLD_MS) {
          logger.warn('api.slow_request', {
            module,
            correlationId,
            durationMs,
            context: { route, method, status },
          });
        } else if (status >= 500) {
          logger.error('api.server_error_response', {
            module,
            correlationId,
            durationMs,
            context: { route, method, status },
          });
        } else {
          logger.info('api.request', {
            module,
            correlationId,
            durationMs,
            context: { route, method, status },
          });
        }

        if (response?.headers?.set) {
          response.headers.set('X-Correlation-ID', correlationId);
        }

        return response;
      } catch (err) {
        const durationMs = Date.now() - startTime;
        recordApiMetric({ route, method, status: 500, durationMs });
        captureException(err, {
          module,
          route,
          event: 'api.unhandled_exception',
          correlationId,
          context: { method, durationMs },
        });

        return NextResponse.json(
          { error: 'Internal server error', correlationId },
          {
            status: 500,
            headers: {
              'Cache-Control': 'no-store',
              'X-Correlation-ID': correlationId,
            },
          }
        );
      }
    });
  };
}
