import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { computeAreaBoard } from "@/server/areaProgress";
import { cronAuthorised } from "@/server/cronAuth";
import { emailEnabled, sendEmails } from "@/server/email";
import {
  areaUnlockEmail, claimEmail, deliver, type AreaUnlockEmailRow, type ClaimEmailRow,
} from "@/server/launchEmails";
import { areaLabel, type AreaKey } from "@/lib/areas";
import { SITE_URL } from "@/lib/siteUrl";

// S7 launch emails, called hourly by pg_cron (0035, private.launch_tick) while
// a switch is on. The database decides who is due, enforces the switches and
// the daily cap, and marks people before we send, so a second call can't email
// anyone twice.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!cronAuthorised(req)) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  // Without a Resend key, leave everyone unmarked.
  if (!emailEnabled()) return NextResponse.json({ skipped: "RESEND_API_KEY not set" });

  const db = createServiceClient();
  const problems: string[] = [];
  const log = (what: string, message: string) => {
    console.error(`[launch] ${what}:`, message);
    problems.push(what);
  };

  const { data: stats, error: statsError } = await db.rpc("launch_email_stats");
  if (statsError || !stats) {
    log("stats failed", statsError?.message ?? "no data");
    return NextResponse.json({ error: "stats failed" }, { status: 500 });
  }

  // 1. Record areas that reached the target for the first time (same numbers
  //    as the public board). The primary key makes it once per area, for good.
  if (stats.area_on) {
    try {
      const fresh = (await computeAreaBoard()).areas.filter((a) => a.unlocked && !stats.unlocked.includes(a.key));
      if (fresh.length) {
        const { error } = await db.from("area_unlocks").upsert(
          fresh.map((a) => ({ area: a.key, players: a.players, weekly_games: a.weeklyGames })),
          { onConflict: "area", ignoreDuplicates: true },
        );
        if (error) log("recording unlock failed", error.message);
      }
    } catch (e) {
      log("area board failed", e instanceof Error ? e.message : String(e));
    }
  }

  // 2. Area news first: it dates faster than a claim link.
  const area = await db.rpc("claim_area_unlock_emails", { p_limit: 25 });
  if (area.error) log("area claim failed", area.error.message);
  const areaRows = (area.data ?? []) as AreaUnlockEmailRow[];
  const areaRes = await deliver(
    areaRows.map((r) => areaUnlockEmail(r, areaLabel(r.area as AreaKey), SITE_URL)), sendEmails);
  for (const i of areaRes.putBack) {
    const { error } = await db.from("area_unlock_emails").delete()
      .eq("waitlist_id", areaRows[i].id).eq("area", areaRows[i].area);
    if (error) log("area put-back failed", error.message);
  }
  areaRes.errors.forEach((e) => log("area send failed", e));

  // 3. Claim links.
  const claim = await db.rpc("claim_profile_emails", { p_limit: 25 });
  if (claim.error) log("profile claim failed", claim.error.message);
  const claimRows = (claim.data ?? []) as ClaimEmailRow[];
  const claimRes = await deliver(claimRows.map((r) => claimEmail(r, SITE_URL)), sendEmails);
  if (claimRes.putBack.length) {
    const { error } = await db.from("waitlist").update({ claim_email_at: null, claim_token_hash: null })
      .in("id", claimRes.putBack.map((i) => claimRows[i].id));
    if (error) log("profile put-back failed", error.message);
  }
  claimRes.errors.forEach((e) => log("profile send failed", e));

  return NextResponse.json(
    { area: areaRes.sent, claim: claimRes.sent, putBack: areaRes.putBack.length + claimRes.putBack.length, problems },
    { status: problems.length ? 502 : 200 },
  );
}
