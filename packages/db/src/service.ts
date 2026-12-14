import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

/** For trusted server jobs only. Never expose this import through a browser entry point. */
export function createServiceDb(url: string, serviceRoleKey: string) {
  return createClient<Database>(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
