"use client";

import { useState } from "react";
import { removeTeam, renameTeam } from "@/server/actions/tournament";
import type { TeamView } from "@/lib/tournamentView";
import { useRun } from "./useRun";

/** The captain's own team: how to pay, rename, withdraw. */
export function MyTeam({ slug, team, entryFee, paymentDetails, canWithdraw }: {
  slug: string; team: TeamView; entryFee: string | null; paymentDetails: string | null; canWithdraw: boolean;
}) {
  const [name, setName] = useState<string | null>(null);
  const { pending, error, run } = useRun();
  return (
    <section className="space-y-3 rounded-2xl border border-pitch/30 bg-pitch/5 p-4">
      <p className="font-bold">
        <span className="text-pitch">{team.name}</span> {team.paid ? "is in and paid ✓" : "is in ✓"}
      </p>
      {!team.paid && (entryFee || paymentDetails) && (
        <div className="text-sm text-white/70">
          {entryFee && <p>Entry: <span className="font-semibold text-white">{entryFee}</span>, paid to the organiser</p>}
          {paymentDetails && (
            <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-ink-900/60 p-3 text-white/80">{paymentDetails}</p>
          )}
          <p className="mt-1 text-xs text-white/40">Use your team name as the reference. The organiser ticks you off.</p>
        </div>
      )}
      {name === null ? (
        <div className="flex gap-4 text-sm text-white/50">
          <button type="button" className="py-1 underline" onClick={() => setName(team.name)}>Rename team</button>
          {canWithdraw && (
            <button type="button" className="py-1 underline" disabled={pending}
              onClick={() => window.confirm("Withdraw your team?") && run(() => removeTeam(slug, team.id))}>
              Withdraw
            </button>
          )}
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(() => renameTeam(slug, team.id, name), () => setName(null)); }}>
          <input aria-label="Team name" className="input-field min-w-0 flex-1" value={name} maxLength={30} required onChange={(e) => setName(e.target.value)} />
          <button type="submit" disabled={pending} className="btn-outline shrink-0 px-4">Save</button>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    </section>
  );
}
