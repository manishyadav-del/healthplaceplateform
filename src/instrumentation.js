export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { captureException } = await import('@/lib/monitoring/tracker');
    const { logger } = await import('@/lib/monitoring/logger');

    if (!globalThis.__healthProcessListenersRegistered) {
      globalThis.__healthProcessListenersRegistered = true;

      process.on('unhandledRejection', (reason) => {
        const err = reason instanceof Error ? reason : new Error(String(reason));
        captureException(err, {
          module: 'process',
          event: 'process.unhandled_rejection',
          source: 'process',
          severity: 'FATAL',
        });
      });

      process.on('uncaughtException', (err) => {
        captureException(err, {
          module: 'process',
          event: 'process.uncaught_exception',
          source: 'process',
          severity: 'FATAL',
        });
      });

      logger.info('monitoring.initialized', {
        module: 'instrumentation',
        context: { runtime: 'nodejs' },
      });
    }
  }
}
