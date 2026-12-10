import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/* ============================================================
   Supabase Auth wiring.
   Set these two variables (via .env or directly below) to enable
   live Supabase authentication:
     VITE_SUPABASE_URL=https://<project>.supabase.co
     VITE_SUPABASE_ANON_KEY=<anon key>
   Expected `profiles`-style convention: user.user_metadata.role
   should contain "waiter" or "admin" (set via Supabase dashboard
   or a trigger on sign-up). Without credentials the app falls
   back to the local demo auth in demoAuth.ts so the preview works.
   ============================================================ */

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null;

export const supabaseEnabled = supabase !== null;
