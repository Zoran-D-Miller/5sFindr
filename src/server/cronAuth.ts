import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

// Bearer CHECKINS_CRON_SECRET: the same value sits in Supabase Vault as
// `checkins_cron_secret`, and pg_cron sends it (migrations 0029, 0035).
export function cronAuthorised(req: NextRequest) {
  const secret = process.env.CHECKINS_CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}
