import { createServiceClient } from "@/lib/supabase/server";
import { emailEnabled } from "@/server/email";
import { areaUnlockEmail, claimEmail } from "@/server/launchEmails";
import { areaLabel, UNLOCK, type AreaKey } from "@/lib/areas";
import { SITE_URL } from "@/lib/siteUrl";
import { LaunchSwitch } from "./LaunchSwitch";

interface Stats {
  claim_on: boolean; area_on: boolean; left_today: number; claim_due: number; claim_sent: number; claimed: number;
  unsubscribed: number; area_due: number; area_sent: number; unlocked: AreaKey[];
}

// /admin: switches, counts and previews for the S7 launch emails.
export async function LaunchEmails() {
  const { data, error } = await createServiceClient().rpc("launch_email_stats");
  const heading = <h2 className="text-sm font-bold uppercase tracking-wide text-white/50">Launch emails</h2>;
  if (error || !data) {
    return (
      <section className="space-y-2">
        {heading}
        <p className="text-sm text-white/60">Not ready: migration 0035 isn’t applied yet.</p>
      </section>
    );
  }
  const s = data as Stats;
  const sample = { id: "", email: "", name: "Sam", unsub_token: "preview" };
  const kinds = [
    {
      kind: "claim" as const, on: s.claim_on, title: "Claim your profile",
      line: `${s.claim_due} to send · ${s.claim_sent} sent · ${s.claimed} claimed`,
      warning: `Start emailing ${s.claim_due} opted-in waitlist people? Up to 25 an hour, 50 a day, 09:00–18:00.`,
      html: claimEmail({ ...sample, founding_number: 47, claim_token: "preview" }, SITE_URL).html,
    },
    {
      kind: "area" as const, on: s.area_on, title: "Area unlocked",
      line: `${s.area_due} to send · ${s.area_sent} sent · unlocked: ${s.unlocked.map(areaLabel).join(", ") || "none yet"}`,
      warning: "Email opted-in people by itself whenever an area reaches its target? Each area is announced once.",
      html: areaUnlockEmail(
        { ...sample, area: "southern", players: UNLOCK.players, weekly_games: UNLOCK.weeklyGames }, areaLabel("southern"), SITE_URL).html,
    },
  ];
  return (
    <section className="space-y-3">
      {heading}
      {!emailEnabled() && <p className="text-sm text-red-400">RESEND_API_KEY isn’t set, so nothing can send.</p>}
      {kinds.map((k) => (
        <div key={k.kind} className="space-y-3 rounded-2xl border border-ink-700 bg-ink-800/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-bold">{k.title}</p>
              <p className="text-xs text-white/60">{k.line}</p>
            </div>
            <LaunchSwitch kind={k.kind} on={k.on} warning={k.warning} />
          </div>
          <details>
            <summary className="cursor-pointer text-xs font-semibold text-pitch">Preview</summary>
            {/* Scripts stay blocked. A bare sandbox="" shows up blank in some browsers. */}
            <iframe title={`${k.title} email`} sandbox="allow-same-origin" srcDoc={k.html} className="mt-2 h-[30rem] w-full rounded-xl border border-ink-700" />
          </details>
        </div>
      ))}
      <p className="text-[11px] text-white/30">
        Only people who ticked “Email me”, once each. {s.left_today} of today’s 50 left (Resend’s free plan allows 100 a
        day for the whole app). {s.unsubscribed} unsubscribed.
      </p>
    </section>
  );
}
