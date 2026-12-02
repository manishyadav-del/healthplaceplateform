import { getCorrelationContext } from './context.js';
import { redactData, serializeSafeError } from './redact.js';

export const LOG_LEVELS = {
  DEBUG: 10,
  INFO: 20,
  WARN: 30,
  ERROR: 40,
  FATAL: 50,
};

function getMinLevel() {
  const configured = (process.env.LOG_LEVEL || '').toUpperCase();
  if (LOG_LEVELS[configured] !== undefined) {
    return LOG_LEVELS[configured];
  }
  return process.env.NODE_ENV === 'production' ? LOG_LEVELS.INFO : LOG_LEVELS.DEBUG;
}

export function formatStructuredLog(level, event, options = {}) {
  const ctxStore = getCorrelationContext();
  const {
    module = ctxStore.module || 'app',
    correlationId = ctxStore.correlationId || null,
    durationMs,
    error,
    context,
  } = options;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    environment: process.env.NODE_ENV || 'development',
    service: 'personal-health-platform',
    module,
    event,
    ...(correlationId ? { correlationId } : {}),
    ...(typeof durationMs === 'number' ? { durationMs } : {}),
    ...(error ? { error: serializeSafeError(error) } : {}),
    ...(context ? { context: redactData(context) } : {}),
  };

  return entry;
}

function emit(level, event, options) {
  const numeric = LOG_LEVELS[level] ?? LOG_LEVELS.INFO;
  if (numeric < getMinLevel()) return null;

  const entry = formatStructuredLog(level, event, options);
  const serialized = JSON.stringify(entry);

  if (numeric >= LOG_LEVELS.ERROR) {
    console.error(serialized);
  } else if (numeric >= LOG_LEVELS.WARN) {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }

  return entry;
}

export const logger = {
  debug: (event, options) => emit('DEBUG', event, options),
  info: (event, options) => emit('INFO', event, options),
  warn: (event, options) => emit('WARN', event, options),
  error: (event, options) => emit('ERROR', event, options),
  fatal: (event, options) => emit('FATAL', event, options),
};
