const SENSITIVE_KEY_PATTERN =
  /^(password|passwordhash|pass|pwd|token|resettoken|accesstoken|refreshtoken|secret|cookie|set-cookie|authorization|auth|apikey|api_key|jwt|session|ssn|notes|description|diagnosis|symptoms|symptom|medication|medicine|dosage|calories|protein|carbs|fat|fibre|fiber|systolic|diastolic|glucose|heartrate|weight|sleepquality|filepath|storagekey|raw|body|payload)$/i;

const PARTIAL_MASK_KEYS = /^(email|phone|mobile|ip|ipaddress)$/i;

/**
 * Scrubs sensitive patterns from free-form strings (JWTs, Bearer tokens, DB URLs, emails).
 */
export function redactString(input) {
  if (typeof input !== 'string') return input;
  return input
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]*/g, '[REDACTED_JWT]')
    .replace(/(postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s'"]+/gi, '$1://[REDACTED_CREDENTIALS]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]');
}

function maskPartial(value) {
  if (typeof value !== 'string') return '[REDACTED]';
  if (value.includes('@')) {
    const [local, domain] = value.split('@');
    return `${local.slice(0, 1)}***@${domain || '***'}`;
  }
  if (value.length <= 4) return '***';
  return `${value.slice(0, 2)}***${value.slice(-2)}`;
}

/**
 * Deeply redacts sensitive keys, PHI fields, and credential patterns from objects/arrays.
 */
export function redactData(value, depth = 0) {
  if (value === null || value === undefined) return value;
  if (depth > 6) return '[TRUNCATED]';

  if (typeof value === 'string') {
    return redactString(value);
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => redactData(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else if (PARTIAL_MASK_KEYS.test(k)) {
        out[k] = maskPartial(String(v));
      } else {
        out[k] = redactData(v, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

/**
 * Serializes an Error safely without leaking secrets or PHI.
 */
export function serializeSafeError(err) {
  if (!err) return null;
  const name = err.name || 'Error';
  const message = redactString(String(err.message || 'Unknown error')).slice(0, 500);
  const code = err.code ? String(err.code) : undefined;
  const rawStack = typeof err.stack === 'string' ? err.stack : '';
  const safeStack = rawStack
    ? redactString(rawStack)
        .split('\n')
        .slice(0, 8)
        .join('\n')
    : undefined;

  return {
    name,
    message,
    ...(code ? { code } : {}),
    ...(safeStack ? { stack: safeStack } : {}),
  };
}
