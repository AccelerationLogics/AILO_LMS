import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

/** For trusted server jobs only. Authorize the operation before calling this client. */
export function createServiceDb(url: string, serviceRoleKey: string) {
  return createClient<Database>(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
