import { createClient } from '@supabase/supabase-js';
import type { Database } from '../../src/lib/supabase/database.types';

function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      !value.includes('your-project-id')
    );
  } catch {
    return false;
  }
}

export interface LogPageViewInput {
  workId: string;
  viewerId: string | null;
  userAgent: string | null;
  referrer: string | null;
  authHeader?: string;
}

export async function recordPageView(
  input: LogPageViewInput
): Promise<{ ok: boolean; skipped?: boolean }> {
  const supabaseUrl = (
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  )?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  const apiKey = serviceKey || anonKey;

  if (!isValidHttpUrl(supabaseUrl) || !apiKey) {
    return { ok: false, skipped: true };
  }

  const client = createClient<Database>(supabaseUrl, apiKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global:
      !serviceKey && input.authHeader
        ? { headers: { Authorization: input.authHeader } }
        : undefined,
  });

  const { error } = await client.from('page_views').insert({
    work_id: input.workId,
    viewer_id: input.viewerId,
    user_agent: input.userAgent,
    referrer: input.referrer,
  });

  if (error) {
    return { ok: false };
  }

  return { ok: true };
}
