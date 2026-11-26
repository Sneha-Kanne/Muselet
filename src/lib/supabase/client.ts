import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/src/lib/supabase/database.types';

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  url: string | null;
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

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

export const isSupabaseConfigured =
  isValidHttpUrl(supabaseUrl) &&
  Boolean(supabaseAnonKey && !supabaseAnonKey.includes('your-supabase-anon-key'));

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl as string, supabaseAnonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  return {
    isConfigured: isSupabaseConfigured,
    url: isSupabaseConfigured ? (supabaseUrl ?? null) : null,
  };
}
