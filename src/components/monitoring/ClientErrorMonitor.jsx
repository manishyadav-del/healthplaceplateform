'use client';

import { useEffect, useRef } from 'react';

export function ClientErrorMonitor() {
  const reportedRef = useRef(new Set());

  useEffect(() => {
    function sendError(name, message, stack) {
      const safeMsg = String(message || 'Unknown client error').slice(0, 500);
      const key = `${name}:${safeMsg}`;
      if (reportedRef.current.has(key)) return;
      if (reportedRef.current.size > 20) return;
      reportedRef.current.add(key);

      const payload = JSON.stringify({
        name: String(name || 'ClientError').slice(0, 100),
        message: safeMsg,
        route: window.location?.pathname || 'unknown',
        stack: stack ? String(stack).slice(0, 1500) : undefined,
      });

      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/monitoring/client-error', blob);
      } else {
        fetch('/api/monitoring/client-error', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    }

    function handleError(event) {
      sendError(
        event.error?.name || 'WindowError',
        event.message || event.error?.message || 'Unhandled window error',
        event.error?.stack
      );
    }

    function handleRejection(event) {
      const reason = event.reason;
      sendError(
        reason?.name || 'UnhandledRejection',
        reason?.message || String(reason || 'Unhandled promise rejection'),
        reason?.stack
      );
    }

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  return null;
}
