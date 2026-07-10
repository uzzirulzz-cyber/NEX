import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "";

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  "";

const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || "";

/**
 * Supabase client — browser-safe (uses public anon key).
 * Use for client-side operations (realtime, storage, auth UI).
 * Respects Row Level Security policies.
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Server-side Supabase client with the service role key.
 * Bypasses Row Level Security — use ONLY on the server (API routes).
 * Never expose this to the client.
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/** JWKS URL for verifying Supabase-issued JWTs */
export const SUPABASE_JWKS_URL =
  process.env.SUPABASE_JWKS_URL ||
  `${supabaseUrl}/auth/v1/.well-known/jwks.json`;
