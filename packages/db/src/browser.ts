import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

export function createBrowserDb(url: string, anonKey: string) {
  return createClient<Database>(url, anonKey);
}
