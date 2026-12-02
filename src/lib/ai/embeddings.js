const DIMENSIONS = 256;

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 'in', 'with',
  'to', 'for', 'of', 'as', 'by', 'it', 'this', 'that', 'are', 'was', 'be', 'have',
  'has', 'had', 'do', 'does', 'did', 'can', 'could', 'should', 'would', 'what',
  'how', 'why', 'when', 'where', 'who', 'my', 'me', 'i', 'you', 'your', 'about',
]);

export function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function hashToken(token) {
  let h = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates a deterministic normalized 256-dim vector embedding for text
 * using unigrams and bigrams. Works offline with zero external dependencies.
 */
export function generateLocalEmbedding(text) {
  const vec = new Array(DIMENSIONS).fill(0);
  const tokens = tokenize(text);
  if (tokens.length === 0) return vec;

  for (let i = 0; i < tokens.length; i += 1) {
    const idx = hashToken(tokens[i]) % DIMENSIONS;
    vec[idx] += 1;

    if (i < tokens.length - 1) {
      const bigram = `${tokens[i]}_${tokens[i + 1]}`;
      const bIdx = hashToken(bigram) % DIMENSIONS;
      vec[bIdx] += 0.7;
    }
  }

  let norm = 0;
  for (let i = 0; i < DIMENSIONS; i += 1) {
    norm += vec[i] * vec[i];
  }
  norm = Math.sqrt(norm);
  if (norm > 0) {
    for (let i = 0; i < DIMENSIONS; i += 1) {
      vec[i] = Number((vec[i] / norm).toFixed(6));
    }
  }
  return vec;
}

export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return 0;
  let dot = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
  }
  return Math.max(0, Math.min(1, dot));
}
