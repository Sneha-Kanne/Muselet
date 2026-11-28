import { GoogleGenAI, ThinkingLevel, type GenerateContentConfig } from '@google/genai';

export interface GeminiGenerateOptions {
  temperature?: number;
  fast?: boolean;
}

export const GEMINI_MODELS = [
  'gemini-3.1-flash-lite', // fast, cheap primary
  'gemini-2.5-flash-lite', // reliable fallback
  'gemini-4-hydrogen', // last-resort
] as const;

function getGeminiApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw new Error('Missing GEMINI_API_KEY');
  }
  return key;
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
      timeout: 45000,
    },
  });
}

function sanitizeErrorText(text: string, apiKey?: string): string {
  let sanitized = text.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[redacted]');
  if (apiKey) {
    sanitized = sanitized.split(apiKey).join('[redacted]');
  }
  return sanitized;
}

function extractStatusCode(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null) {
    const record = error as Record<string, unknown>;
    if (typeof record.status === 'number') return record.status;
    if (typeof record.statusCode === 'number') return record.statusCode;
    if (typeof record.code === 'number') return record.code;
  }
  if (error instanceof Error) {
    const match = error.message.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
    if (match) return Number(match[1]);
  }
  return undefined;
}

function formatGeminiError(error: unknown, apiKey: string): {
  err: Error;
  status?: number;
  isInvalidKey: boolean;
  shouldFallback: boolean;
} {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const cleanMessage = sanitizeErrorText(rawMessage, apiKey).slice(0, 400);
  const status = extractStatusCode(error);

  const isInvalidKey =
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED|api[_ ]?key.*invalid|permission/i.test(cleanMessage);

  const isRateLimited = status === 429 || /RESOURCE_EXHAUSTED|rate limit|quota/i.test(cleanMessage);
  const isModelIssue =
    status === 404 ||
    /NOT_FOUND|no longer available|not supported|unknown model|invalid model/i.test(cleanMessage);
  const isServerOrNetwork =
    (status !== undefined && status >= 500) ||
    (error instanceof Error &&
      (error.name === 'AbortError' ||
        error.name === 'TimeoutError' ||
        error.name === 'TypeError')) ||
    /fetch failed|ECONNRESET|ETIMEDOUT|timeout|aborted|network/i.test(cleanMessage);

  let formattedError: Error;
  if (isRateLimited) {
    formattedError = new Error('AI is busy (rate limit). Try again in a moment.');
  } else if (status === 400 || status === 404 || isModelIssue) {
    formattedError = new Error(`Gemini rejected the request: ${cleanMessage}`);
  } else if (status !== undefined) {
    formattedError = new Error(`Gemini request failed (${status}): ${cleanMessage}`);
  } else {
    formattedError = new Error(cleanMessage || 'Gemini request failed.');
  }

  const shouldFallback =
    !isInvalidKey && (isRateLimited || isModelIssue || isServerOrNetwork);

  return {
    err: formattedError,
    status,
    isInvalidKey,
    shouldFallback,
  };
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

// Transient conditions worth retrying on the same model before falling back:
// rate limits, server overload (5xx), timeouts, network resets.
function isTransient(status: number | undefined, message: string): boolean {
  if (status === 429 || (status !== undefined && status >= 500)) return true;
  return /RESOURCE_EXHAUSTED|rate limit|quota|overloaded|busy|503|502|504|fetch failed|ECONNRESET|ETIMEDOUT|timeout|aborted|network|UNAVAILABLE|INTERNAL|empty text/i.test(
    message
  );
}

async function callGeminiWithFallback(
  prompt: string,
  options: GeminiGenerateOptions & { jsonMode: boolean }
): Promise<{ text: string; model: string }> {
  const key = getGeminiApiKey();
  const ai = createGeminiClient(key);
  let lastError: Error | null = null;

  // Attempt each model; retry transient failures with exponential backoff.
  const MAX_ATTEMPTS_PER_MODEL = 3;
  const BACKOFF_MS = [350, 900]; // short — user is waiting

  for (let i = 0; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i];
    const hasMoreModels = i < GEMINI_MODELS.length - 1;

    const config: GenerateContentConfig = {};
    if (!model.startsWith('gemini-4-') && options.temperature !== undefined) {
      config.temperature = options.temperature;
    }
    if (options.jsonMode) {
      config.responseMimeType = 'application/json';
    }
    if (options.fast) {
      config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }

    let modelAttempt = 0;
    // eslint-disable-next-line no-constant-condition
    while (true) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: Object.keys(config).length > 0 ? config : undefined,
        });

        const text = response.text ?? '';
        if (!text.trim()) {
          throw new Error(`Gemini returned empty text for model "${model}".`);
        }

        return { text, model };
      } catch (error) {
        const { err, status, shouldFallback } = formatGeminiError(error, key);
        lastError = err;
        modelAttempt += 1;

        const transient = isTransient(status, err.message);

        // 1) Retry same model on transient errors with backoff.
        if (transient && modelAttempt < MAX_ATTEMPTS_PER_MODEL) {
          const waitMs = BACKOFF_MS[Math.min(modelAttempt - 1, BACKOFF_MS.length - 1)];
          console.info(
            `[gemini] Transient error on "${model}" (${status ?? 'busy'}); retrying in ${waitMs}ms (attempt ${modelAttempt}/${MAX_ATTEMPTS_PER_MODEL}).`
          );
          await sleep(waitMs);
          continue;
        }

        // 2) Fall back to next model.
        if (hasMoreModels && (shouldFallback || transient)) {
          console.info(
            `[gemini] Switching from "${model}" to fallback model (${status ?? 'busy'}).`
          );
          break; // out of retry loop -> next model
        }

        // 3) Give up.
        throw err;
      }
    }
  }

  throw lastError ?? new Error('All Gemini fallback models failed.');
}

export async function generateText(
  prompt: string,
  options: GeminiGenerateOptions = {}
): Promise<string> {
  const { text } = await callGeminiWithFallback(prompt, {
    ...options,
    jsonMode: false,
  });
  return text;
}

export async function checkGeminiHealth(): Promise<{
  ok: boolean;
  model: string;
  reply: string;
}> {
  const { text, model } = await callGeminiWithFallback(
    'Reply with the single word: OK',
    { fast: true, jsonMode: false }
  );
  return {
    ok: true,
    model,
    reply: text.trim(),
  };
}

export function parseGeminiJSON<T = unknown>(rawText: string): T {
  const stripped = rawText.replace(/```json|```/gi, '').trim();

  try {
    return JSON.parse(stripped) as T;
  } catch {
    const match = stripped.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (match) {
      try {
        return JSON.parse(match[0]) as T;
      } catch {
        // Fall through to detailed error below
      }
    }
    throw new Error(
      `Failed to parse JSON from Gemini response. Raw text: ${rawText.slice(0, 500)}`
    );
  }
}

export async function generateJSON<T = unknown>(
  prompt: string,
  options: GeminiGenerateOptions = {}
): Promise<T> {
  const { text } = await callGeminiWithFallback(prompt, {
    ...options,
    jsonMode: true,
  });
  return parseGeminiJSON<T>(text);
}
