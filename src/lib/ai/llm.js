import { logger } from '../monitoring/logger.js';

const LLM_TIMEOUT_MS = Number(process.env.AI_LLM_TIMEOUT_MS || 15000);
const MAX_OUTPUT_TOKENS = Number(process.env.AI_MAX_OUTPUT_TOKENS || 550);

async function fetchWithTimeout(url, options, timeoutMs = LLM_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callWithRetry(fn, retries = 1) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 300));
      }
    }
  }
  throw lastErr;
}

/**
 * Built-in deterministic grounded synthesizer used when no external LLM API key
 * is configured or when an external provider fails. Never invents citations.
 */
function synthesizeGroundedAnswer({ question, citations, personalContext }) {
  const parts = [];

  if (personalContext?.usedPersonalContext && personalContext.summaryText) {
    parts.push(
      `**Based on your authorized personal records (${personalContext.usedCategories.join(', ')}):**\n` +
        personalContext.summaryText
    );
  }

  if (citations.length > 0) {
    parts.push('**Platform-Reviewed Educational Guidance:**');
    for (const src of citations.slice(0, 3)) {
      const snippet = src.content
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 320);
      parts.push(`- **${src.title}** (${src.category}): ${snippet}...`);
    }
  } else if (!personalContext?.usedPersonalContext) {
    parts.push(
      `I could not find approved platform articles directly matching "${question.slice(0, 100)}". ` +
        'Because this assistant only treats reviewed platform content as verified knowledge, I cannot verify ungrounded claims on this topic.'
    );
  }

  parts.push(
    '*Note: This summary is for general health education only and is not a medical diagnosis or prescription. Please consult a qualified healthcare clinician for medical decisions.*'
  );

  return {
    text: parts.join('\n\n'),
    provider: 'grounded-rag',
    promptTokens: Math.ceil(question.length / 4),
    completionTokens: Math.ceil(parts.join(' ').length / 4),
  };
}

export async function generateGroundedCompletion({
  systemPrompt,
  userPrompt,
  question,
  citations,
  personalContext,
  mockResponse = null,
}) {
  if (mockResponse) {
    return {
      text: mockResponse,
      provider: 'mock',
      promptTokens: 50,
      completionTokens: Math.ceil(mockResponse.length / 4),
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const data = await callWithRetry(async () => {
        const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model,
            max_tokens: MAX_OUTPUT_TOKENS,
            temperature: 0.2,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
          }),
        });
        if (!res.ok) {
          throw new Error(`OpenAI provider error: HTTP ${res.status}`);
        }
        return res.json();
      });

      const text = data?.choices?.[0]?.message?.content;
      if (text) {
        return {
          text,
          provider: `openai:${model}`,
          promptTokens: data?.usage?.prompt_tokens || 0,
          completionTokens: data?.usage?.completion_tokens || 0,
        };
      }
    } catch (err) {
      logger.warn('ai.provider_fallback', {
        module: 'ai',
        error: err,
        context: { failedProvider: 'openai' },
      });
    }
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const data = await callWithRetry(async () => {
        const res = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
              generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS, temperature: 0.2 },
            }),
          }
        );
        if (!res.ok) {
          throw new Error(`Gemini provider error: HTTP ${res.status}`);
        }
        return res.json();
      });

      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return {
          text,
          provider: `gemini:${model}`,
          promptTokens: data?.usageMetadata?.promptTokenCount || 0,
          completionTokens: data?.usageMetadata?.candidatesTokenCount || 0,
        };
      }
    } catch (err) {
      logger.warn('ai.provider_fallback', {
        module: 'ai',
        error: err,
        context: { failedProvider: 'gemini' },
      });
    }
  }

  return synthesizeGroundedAnswer({ question, citations, personalContext });
}
