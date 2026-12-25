import { createClient } from "@supabase/supabase-js";

// Server-side client for anything that emails a link. The normal client uses
// PKCE: its links only work in the browser that asked for them, so opening the
// email in another app or on another device failed. "implicit" links carry the
// login themselves (in the URL #hash) and /auth/finish picks it up anywhere.
export function createEmailClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
