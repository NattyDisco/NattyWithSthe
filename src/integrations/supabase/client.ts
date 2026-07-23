import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

// Hard safety check (prevents silent wrong project usage)
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("Missing Supabase environment variables")
}

// Authenticated client — used for Super Admin (email/password) auth.
export const supabase = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      storage: localStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)

// Anon client — used for employee login lookups directly against the
// employees table. Employees do NOT have Supabase Auth accounts, so
// their login must run with the anon key (RLS grants anon SELECT on
// employees). It does not persist a session.
// Note: unique storageKey avoids "Multiple GoTrueClient instances detected"
// when both `supabase` and `anonSupabase` coexist in the same context.
export const anonSupabase = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      storageKey: 'anon-auth',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  }
)
