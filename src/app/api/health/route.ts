import { NextResponse } from "next/server";
import { getAuthSettings } from "@/lib/authSettings";

// GET /api/health: is the site up, can it reach Supabase, and which sign-ins are on?
// Called daily by .github/workflows/keepalive.yml, which also keeps the free Supabase project from
// pausing after 7 quiet days (a real REST request counts as activity). Public, read-only, no secrets.
export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let db = false;
  if (url && key) {
    try {
      // The PostgREST root answers with the API schema: a cheap request that still reaches the database.
      const res = await fetch(`${url}/rest/v1/matches?select=id&limit=1`, { headers: { apikey: key }, cache: "no-store" });
      db = res.ok;
    } catch {
      db = false;
    }
  }
  const auth = await getAuthSettings();
  return NextResponse.json({ ok: db, db, guestJoin: auth.anonymous, google: auth.google }, { status: db ? 200 : 503 });
}
