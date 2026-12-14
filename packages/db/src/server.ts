import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

/** Use a verified user JWT from the current request. Never pass an unverified header. */
export function createServerDb(url: string, anonKey: string, verifiedAccessToken: string) {
  return createClient<Database>(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${verifiedAccessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
