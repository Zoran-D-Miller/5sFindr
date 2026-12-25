"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { enterTeam } from "@/server/actions/tournament";
import { PasswordlessOptions } from "@/components/auth/PasswordlessOptions";
import { track } from "@/lib/analytics";
import { useRun } from "./useRun";

/** Captain enters a team: team name + first name + WhatsApp. No account (see GuestJoin for the game version). */
export function TeamEntry({ slug, hasDetails, signedIn, guestOn, googleOn }: {
  slug: string; hasDetails: boolean; signedIn: boolean; guestOn: boolean; googleOn: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, error, run } = useRun();

  if (!open) {
    return (
      <div className="space-y-2">
        <button type="button" onClick={() => setOpen(true)} className="btn-primary w-full">Enter a team</button>
        <p className="text-center text-xs text-white/40">
          {guestOn ? "No account needed: just a team name, your name and WhatsApp." : "No app needed."}
        </p>
      </div>
    );
  }

  // Fail-safe: guest sign-in switched off in Supabase → email link, then back here signed in.
  if (!guestOn && !signedIn) {
    return (
      <div className="space-y-1 rounded-2xl border border-pitch/30 bg-pitch/5 p-4">
        <p className="text-sm font-bold">Enter a team</p>
        <p className="text-xs text-white/60">We’ll email you a link. Tap it, then enter your team here.</p>
        <PasswordlessOptions next={`/t/${slug}`} allowGoogle={googleOn} intent="join" passwordHint={false} />
      </div>
    );
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    run(
      () => enterTeam(slug, text("team"), hasDetails ? undefined : {
        name: text("name"), phone: text("phone"), consent: f.get("consent") === "on",
      }),
      () => {
        track("team_in");
        router.refresh();
      },
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-pitch/30 bg-pitch/5 p-4">
      <p className="text-sm font-bold">Enter a team</p>
      <input name="team" aria-label="Team name" placeholder="Team name" maxLength={30} required autoFocus className="input-field" />
      {!hasDetails && (
        <>
          <input name="name" aria-label="Your first name" placeholder="Your first name" autoComplete="given-name" maxLength={40} required className="input-field" />
          <input name="phone" type="tel" inputMode="tel" aria-label="WhatsApp number" placeholder="WhatsApp number (082 123 4567)"
            autoComplete="tel" required className="input-field" />
          <label className="flex items-start gap-2 text-xs leading-relaxed text-white/60">
            <input type="checkbox" name="consent" required className="mt-0.5 accent-pitch" />
            <span>
              The organiser and 5sFindr can use my name and WhatsApp number to sort out this tournament. See the{" "}
              <a href="/privacy" target="_blank" rel="noopener" className="underline">privacy policy</a>.
            </span>
          </label>
        </>
      )}
      <button type="submit" disabled={pending} className="btn-primary w-full">{pending ? "Entering…" : "Enter team"}</button>
      {error && <p role="alert" className="text-center text-sm text-red-400">{error}</p>}
    </form>
  );
}
