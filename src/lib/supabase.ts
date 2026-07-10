import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";

/**
 * Supabase client — browser-safe (uses public anon key).
 * Use for client-side auth, realtime subscriptions, and storage.
 * For server-side DB queries, use Prisma (`@/lib/db`) against the
 * Supabase Postgres connection string.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Server-side Supabase client with service role key (if available).
 * Bypasses Row Level Security — use ONLY on the server.
 */
export const supabaseAdmin = (() => {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return null;
  return createClient(supabaseUrl, serviceKey);
})();
