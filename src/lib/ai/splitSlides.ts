import { z } from 'zod';
import { generateJSON } from '../../../server/lib/gemini';
import type {
  SplitSlideItem,
  SplitSlidesRequest,
  SplitSlidesResponse,
} from '../../types/carousel';

export const SplitSlidesRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(5, 'Please provide text to split into carousel slides.')
    .max(25000, 'Text excerpt is too long to split.'),
  title: z.string().trim().max(200).optional(),
  contentType: z.enum(['poem', 'story', 'quote', 'note']).optional(),
  authorName: z.string().trim().max(100).optional(),
  authorHandle: z.string().trim().max(60).optional(),
});

const SlideItemSchema = z.object({
  type: z.enum(['cover', 'content', 'closing', 'signature']).catch('content'),
  text: z.string().trim().min(1).catch(''),
  title: z.string().trim().optional(),
  layout: z.enum(['centered', 'left', 'justified', 'poetry-stanza']).default('poetry-stanza').catch('poetry-stanza'),
});

export const SplitSlidesResponseSchema = z.object({
  slides: z.array(SlideItemSchema).min(1).max(20),
});

export function localHeuristicSplit(params: SplitSlidesRequest): SplitSlidesResponse {
  const title = params.title?.trim() || 'Untitled';
  const authorName = params.authorName?.trim() || 'Muselet Writer';
  const authorHandle = params.authorHandle?.trim() || '@muselet';
  const rawText = params.text.trim();

  // Split by double line breaks (stanzas/paragraphs)
  const blocks = rawText
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const slides: SplitSlideItem[] = [];

  // 1. Cover slide
  const firstBlock = blocks[0] || '';
  const firstLine = firstBlock.split('\n')[0] || '';
  slides.push({
    type: 'cover',
    title,
    text: firstLine ? `“${firstLine.slice(0, 90)}”` : title,
    layout: 'centered',
  });

  // 2. Content slides
  if (blocks.length <= 1) {
    // If only one block, split lines into 2-4 lines per slide
    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const chunkSize = Math.max(2, Math.ceil(lines.length / 4));
    for (let i = 0; i < lines.length; i += chunkSize) {
      const slice = lines.slice(i, i + chunkSize).join('\n');
      slides.push({
        type: 'content',
        text: slice,
        layout: 'poetry-stanza',
      });
    }
  } else {
    for (const block of blocks) {
      slides.push({
        type: 'content',
        text: block,
        layout: params.contentType === 'story' ? 'left' : 'poetry-stanza',
      });
    }
  }

  // 3. Signature / closing slide
  slides.push({
    type: 'signature',
    title,
    text: `Written by ${authorName}\n${authorHandle}`,
    layout: 'centered',
  });

  return { slides };
}

export async function splitTextIntoSlides(
  params: SplitSlidesRequest
): Promise<SplitSlidesResponse> {
  const isPoem = params.contentType === 'poem' || !params.contentType;
  const targetCountRange = isPoem ? '5-8 slides' : '6-10 slides';

  const prompt = [
    'Act as an expert literary editor formatting a manuscript into an Instagram carousel spread.',
    `Text title: "${params.title || 'Untitled'}"`,
    `Form: ${params.contentType || 'poem'}`,
    `Author: ${params.authorName || 'Writer'}`,
    `Aim for ${targetCountRange}.`,
    'CRITICAL GUIDELINES:',
    '- Respect stanza and paragraph breaks.',
    '- NEVER cut a sentence or poetic line awkwardly across slides.',
    '- Preserve exact Indian language scripts (Devanagari, Telugu, Tamil, Malayalam) verbatim without altering vowel signs, conjuncts, or words.',
    '- First slide should be of type "cover" with the piece title or opening hook.',
    '- Middle slides should be of type "content" containing natural stanzas or readable paragraphs.',
    '- Final slide should be of type "signature" or "closing" crediting the piece.',
    'Return ONLY valid JSON matching this exact structure:',
    '{ "slides": [{ "type": "cover" | "content" | "closing" | "signature", "text": string, "title": string (optional), "layout": "centered" | "left" | "justified" | "poetry-stanza" }] }',
    '--- TEXT TO SPLIT ---',
    params.text,
  ].join('\n');

  try {
    const rawJson = await generateJSON<unknown>(prompt, { temperature: 0.2 });
    return SplitSlidesResponseSchema.parse(rawJson);
  } catch (error) {
    console.warn('[splitSlides] Gemini split failed, using smart local heuristic splitter:', error);
    return localHeuristicSplit(params);
  }
}
