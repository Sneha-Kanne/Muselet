import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { checkGeminiHealth } from './server/lib/gemini';
import { recordPageView } from './server/lib/supabaseServer';
import { InspireRequestSchema, generateInspiration } from './src/lib/ai/inspire';
import {
  AnalyzeRequestSchema,
  MoodCaptionsRequestSchema,
  analyzeWriting,
  generateMoodCaptions,
} from './src/lib/ai/analyze';
import {
  SplitSlidesRequestSchema,
  splitTextIntoSlides,
} from './src/lib/ai/splitSlides';

const LogViewSchema = z.object({
  work_id: z.string().uuid('Invalid work_id'),
  viewer_id: z.string().uuid().nullable().optional(),
  referrer: z.string().max(1024).nullable().optional(),
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

// In-memory cache for high-concurrency scale preparation (10-minute TTL)
const cache = new Map<string, unknown>();

function getCachedOrCompute<T>(key: string, computeFn: () => Promise<T>): Promise<T> {
  if (cache.has(key)) {
    return Promise.resolve(cache.get(key) as T);
  }
  return computeFn().then((result) => {
    cache.set(key, result);
    setTimeout(() => {
      cache.delete(key);
    }, 600_000); // 10 minutes
    return result;
  });
}

// IP-based Rate Limiter factory
function createRateLimiter(
  maxRequests: number,
  windowMs = 60000,
  message = 'Too many requests. Please slow down.'
) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    if (!hits.has(ip)) hits.set(ip, []);
    const requests = hits.get(ip)!.filter((time) => now - time < windowMs);

    if (requests.length >= maxRequests) {
      res.status(429).json({ error: message });
      return;
    }

    requests.push(now);
    hits.set(ip, requests);
    next();
  };
}

const rateLimiter = createRateLimiter(25, 60000);

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  return String(err);
}

function handleAiRouteError(err: unknown, res: Response) {
  const msg = extractErrorMessage(err);
  console.error('[AI Route Error]', err);

  if (/429|rate limit|busy|overwhelmed|quota|RESOURCE_EXHAUSTED|502|503|504/i.test(msg)) {
    res.status(503).json({
      error: 'AI_BUSY',
      message: 'Our muse is currently overwhelmed. Please try again in 30 seconds.',
    });
  } else {
    res.status(500).json({ error: msg, message: msg });
  }
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/ai-health', async (_req: Request, res: Response) => {
    try {
      const health = await checkGeminiHealth();
      res.status(200).json({ ok: true, model: health.model });
    } catch (err) {
      console.error('[/api/ai-health]', err);
      res.status(500).json({
        ok: false,
        error: extractErrorMessage(err),
      });
    }
  });

  app.post('/api/inspire', rateLimiter, async (req: Request, res: Response) => {
    try {
      const validation = InspireRequestSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error:
            validation.error.issues[0]?.message ||
            'Invalid inspiration request payload.',
        });
        return;
      }

      const cacheKey = `inspire:${JSON.stringify(validation.data)}`;
      const result = await getCachedOrCompute(cacheKey, () =>
        generateInspiration(validation.data.seed, validation.data.category)
      );
      res.status(200).json(result);
    } catch (err) {
      handleAiRouteError(err, res);
    }
  });

  app.post('/api/analyze', rateLimiter, async (req: Request, res: Response) => {
    try {
      const validation = AnalyzeRequestSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error:
            validation.error.issues[0]?.message ||
            'Please provide draft text to analyze.',
        });
        return;
      }

      const cacheKey = `analyze:${JSON.stringify(validation.data)}`;
      const result = await getCachedOrCompute(cacheKey, () =>
        analyzeWriting(
          validation.data.content,
          validation.data.title,
          validation.data.content_type
        )
      );
      res.status(200).json(result);
    } catch (err) {
      handleAiRouteError(err, res);
    }
  });

  const handleMoodRequest = async (req: Request, res: Response) => {
    try {
      const validation = MoodCaptionsRequestSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error:
            validation.error.issues[0]?.message ||
            'Please provide a tone to generate mood recommendations.',
        });
        return;
      }

      const cacheKey = `mood:${JSON.stringify(validation.data)}`;
      const result = await getCachedOrCompute(cacheKey, () =>
        generateMoodCaptions(validation.data)
      );
      res.status(200).json(result);
    } catch (err) {
      handleAiRouteError(err, res);
    }
  };

  app.post('/api/mood', rateLimiter, handleMoodRequest);
  app.post('/api/mood-captions', rateLimiter, handleMoodRequest);

  app.post('/api/split-slides', rateLimiter, async (req: Request, res: Response) => {
    try {
      const validation = SplitSlidesRequestSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error:
            validation.error.issues[0]?.message ||
            'Please provide valid manuscript text to split.',
        });
        return;
      }

      const cacheKey = `split:${JSON.stringify(validation.data)}`;
      const result = await getCachedOrCompute(cacheKey, () =>
        splitTextIntoSlides(validation.data)
      );
      res.status(200).json(result);
    } catch (err) {
      handleAiRouteError(err, res);
    }
  });

  app.post('/api/log-view', async (req: Request, res: Response) => {
    try {
      const validation = LogViewSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({ ok: false });
        return;
      }

      const result = await recordPageView({
        workId: validation.data.work_id,
        viewerId: validation.data.viewer_id ?? null,
        userAgent: (req.get('user-agent') ?? '').slice(0, 512) || null,
        referrer:
          (validation.data.referrer ?? req.get('referer') ?? '').slice(0, 1024) ||
          null,
        authHeader: req.get('authorization'),
      });

      res.status(200).json({ ok: result.ok });
    } catch {
      res.status(200).json({ ok: false });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');

    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
    }

    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`Muselet server listening on http://localhost:${PORT}`);
  });
}

void startServer();
