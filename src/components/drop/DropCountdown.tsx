"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { releaseDropNow, setDropReminder } from "@/server/actions/drop";
import { dropWhen } from "@/lib/drop";

function left(ms: number) {
  if (ms <= 0) return "Dropping now…";
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return d > 0 ? `${d}d ${h}h ${m}m` : h > 0 ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
}

// S6 The Drop: a held game. Countdown to the Drop, add it to your calendar,
// "Email me when it drops" (signed in with an email), and for the organiser
// "Open it now". Joining is closed until the Drop (the DB enforces it).
export function DropCountdown({
  matchId,
  dropAtIso,
  shareSlug,
  isOrganizer,
  canEmail,
  reminded,
  signedIn,
}: {
  matchId: string;
  dropAtIso: string;
  shareSlug: string;
  isOrganizer: boolean;
  canEmail: boolean;
  reminded: boolean;
  signedIn: boolean;
}) {
  const router = useRouter();
  const target = new Date(dropAtIso).getTime();
  const [now, setNow] = useState(() => Date.now());
  const [on, setOn] = useState(reminded);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= target) {
        clearInterval(id);
        setTimeout(() => router.refresh(), 1500);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [target, router]);

  function remind() {
    setError("");
    const next = !on;
    start(async () => {
      const res = await setDropReminder(matchId, next);
      if (res.ok) setOn(next);
      else setError(res.error);
    });
  }

  function release() {
    setError("");
    start(async () => {
      const res = await releaseDropNow(matchId);
      if (res.ok) router.refresh();
      else setError(res.error);
    });
  }

  return (
    <section className="space-y-3 rounded-2xl border border-pitch/40 bg-pitch/5 p-4 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-pitch">The Drop</p>
      <p className="font-display text-4xl font-black tabular-nums">{left(target - now)}</p>
      <p className="text-sm text-white/60">
        Opens {dropWhen(dropAtIso)}. Spots are first come, first served from then.
      </p>

      {isOrganizer ? (
        <>
          <p className="text-xs text-white/45">
            Share the link now: people see this countdown. You can open it early if you need players sooner.
          </p>
          <button type="button" onClick={release} disabled={pending} className="w-full rounded-2xl border border-ink-600 py-2.5 text-sm font-semibold text-white/80 hover:border-pitch disabled:opacity-60">
            {pending ? "Opening…" : "Open it now"}
          </button>
        </>
      ) : (
        <div className="space-y-2">
          {canEmail && (
            <button type="button" onClick={remind} disabled={pending} className={on ? "w-full rounded-2xl border border-pitch py-2.5 text-sm font-bold text-pitch disabled:opacity-60" : "btn-primary w-full disabled:opacity-60"}>
              {pending ? "…" : on ? "✓ We’ll email you when it drops" : "Email me when it drops"}
            </button>
          )}
          <a href={`/api/drop/${encodeURIComponent(shareSlug)}/ics`} className="block w-full rounded-2xl border border-ink-600 py-2.5 text-sm font-semibold text-white/80 hover:border-pitch">
            Add the Drop to my calendar
          </a>
          {!signedIn && (
            <p className="text-xs text-white/40">Tap “I’m in” here when it opens. No app or account needed.</p>
          )}
        </div>
      )}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </section>
  );
}
