// Server only. Which sign-in methods are switched on in Supabase Auth right now, read from Supabase's public
// /auth/v1/settings endpoint (cached 5 minutes). The app adapts by itself when a provider is turned on or off
// in the dashboard: no redeploy, and no button that can only fail.
export type AuthSettings = { google: boolean; anonymous: boolean };

export async function getAuthSettings(): Promise<AuthSettings> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Unknown → keep the guest path (it reports its own errors) and hide Google (a dead Google button is worse).
  const fallback: AuthSettings = { google: false, anonymous: true };
  if (!url || !key) return fallback;
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, next: { revalidate: 300 } });
    if (!res.ok) return fallback;
    const s = (await res.json()) as { external?: Record<string, boolean>; anonymous_users?: boolean };
    return { google: !!s.external?.google, anonymous: (s.external?.anonymous_users ?? s.anonymous_users) !== false };
  } catch {
    return fallback;
  }
}
