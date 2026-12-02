import { PrismaClient } from '@prisma/client';
import { recordDbQuery } from './monitoring/metrics.js';
import { captureException } from './monitoring/tracker.js';
import { logger } from './monitoring/logger.js';

const globalForPrisma = global;

function summarizeSqlOperation(sql) {
  if (typeof sql !== 'string') return 'query';
  const match = sql.trim().match(/^(SELECT|INSERT|UPDATE|DELETE|BEGIN|COMMIT|ROLLBACK)\b/i);
  const verb = match ? match[1].toUpperCase() : 'QUERY';
  const tableMatch = sql.match(/(?:FROM|INTO|UPDATE)\s+"?([A-Za-z0-9_]+)"?/i);
  return tableMatch ? `${verb} ${tableMatch[1]}` : verb;
}

function createPrismaClient() {
  const client = new PrismaClient({
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'warn' },
      { emit: 'event', level: 'error' },
    ],
  });

  client.$on('query', (e) => {
    const operation = summarizeSqlOperation(e.query);
    recordDbQuery({ operation, durationMs: e.duration || 0, error: false });
    if ((e.duration || 0) >= Number(process.env.SLOW_DB_QUERY_MS || 200)) {
      logger.warn('db.slow_query', {
        module: 'database',
        durationMs: e.duration,
        context: { operation },
      });
    }
  });

  client.$on('warn', (e) => {
    logger.warn('db.prisma_warn', {
      module: 'database',
      context: { target: e.target || 'prisma' },
    });
  });

  client.$on('error', (e) => {
    recordDbQuery({ operation: 'error', durationMs: 0, error: true });
    captureException(new Error(e.message || 'Prisma database error'), {
      module: 'database',
      event: 'db.prisma_error',
      source: 'prisma',
    });
  });

  return client;
}

export const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
