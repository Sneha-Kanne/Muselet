import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock @google/genai before importing module under test
const generateContentMock = vi.fn();
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { generateContent: generateContentMock };
  },
  ThinkingLevel: { LOW: 'LOW' },
}));

import { generateJSON, generateText, parseGeminiJSON } from './gemini';

describe('parseGeminiJSON', () => {
  it('parses raw, fenced, and embedded JSON', () => {
    expect(parseGeminiJSON('{"a":1}')).toEqual({ a: 1 });
    expect(parseGeminiJSON('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseGeminiJSON('here you go: {"a":1} thanks')).toEqual({ a: 1 });
  });
  it('throws on garbage', () => {
    expect(() => parseGeminiJSON('no json here')).toThrow();
  });
});

describe('generateText resilience', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-key';
    generateContentMock.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('throws Missing GEMINI_API_KEY when unset', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(generateText('hi')).rejects.toThrow(/GEMINI_API_KEY/);
  });

  it('retries transient 503 then succeeds', async () => {
    generateContentMock
      .mockRejectedValueOnce(Object.assign(new Error('UNAVAILABLE 503'), { status: 503 }))
      .mockResolvedValueOnce({ text: 'OK' });
    const out = await generateText('hi');
    expect(out).toBe('OK');
    expect(generateContentMock).toHaveBeenCalledTimes(2);
  });

  it('falls back to next model after persistent transient failure', async () => {
    generateContentMock
      .mockRejectedValueOnce(Object.assign(new Error('503'), { status: 503 }))
      .mockRejectedValueOnce(Object.assign(new Error('503'), { status: 503 }))
      .mockRejectedValueOnce(Object.assign(new Error('503'), { status: 503 }))
      .mockResolvedValueOnce({ text: 'from-fallback' });
    const out = await generateText('hi');
    expect(out).toBe('from-fallback');
  });

  it('does NOT retry invalid key', async () => {
    generateContentMock.mockRejectedValue(Object.assign(new Error('API_KEY_INVALID'), { status: 401 }));
    await expect(generateText('hi')).rejects.toThrow();
    expect(generateContentMock).toHaveBeenCalledTimes(1);
  });
});

describe('generateJSON', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-key';
    generateContentMock.mockReset();
  });
  it('parses JSON responses', async () => {
    generateContentMock.mockResolvedValue({ text: '{"ok":true}' });
    const r = await generateJSON<{ ok: boolean }>('hi');
    expect(r.ok).toBe(true);
  });
});
