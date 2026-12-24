"use client";

import { useState } from "react";
import { setScore } from "@/server/actions/tournament";
import type { ResolvedFixture, Side } from "@/lib/tournament";
import { useRun } from "./useRun";

const STAGE = { group: "", qf: "Quarter-final", sf: "Semi-final", final: "Final" } as const;

/** One game: time, teams, score. The organiser taps the score to enter or correct it. */
export function FixtureRow({ slug, f, names, time, showPitch, groupLabel, canScore }: {
  slug: string; f: ResolvedFixture; names: Record<string, string>; time: string; showPitch: boolean; groupLabel: string; canScore: boolean;
}) {
  const saved = f.homeScore !== null && f.awayScore !== null;
  const [editing, setEditing] = useState(false);
  const [home, setHome] = useState("");
  const [away, setAway] = useState("");
  const [pens, setPens] = useState<Side | null>(null);
  const { pending, error, run, setError } = useRun();

  const homeName = f.home ? names[f.home] : f.homeLabel;
  const awayName = f.away ? names[f.away] : f.awayLabel;
  const ready = canScore && !!f.home && !!f.away;
  const level = f.stage !== "group" && home !== "" && home === away;
  const meta = [time, showPitch ? `Pitch ${f.pitch}` : "", f.stage === "group" ? groupLabel : `${STAGE[f.stage]}${f.stage === "final" ? "" : ` ${f.n}`}`]
    .filter(Boolean).join(" · ");

  function open() {
    setHome(f.homeScore?.toString() ?? "");
    setAway(f.awayScore?.toString() ?? "");
    setPens(f.pens);
    setError("");
    setEditing(true);
  }
  const save = (h: number | null, a: number | null, p: Side | null) =>
    run(() => setScore(slug, f.id, h, a, p), () => setEditing(false));
  const team = (id: string | null, name: string, side: "text-right" | "text-left") => (
    <span className={`min-w-0 flex-1 break-words text-sm leading-tight ${side} ${id ? "font-semibold" : "text-white/40"}`}>{name}</span>
  );

  const score = saved ? `${f.homeScore} – ${f.awayScore}` : "v";
  return (
    <li className="py-2.5">
      <p className="text-center text-[11px] text-white/40">{meta}</p>
      {editing ? (
        <form className="mt-1 space-y-2" onSubmit={(e) => {
          e.preventDefault();
          if (level && !pens) return setError("Level: tap who won on penalties.");
          save(Number(home), Number(away), level ? pens : null);
        }}>
          <div className="flex items-center gap-2">
            {team(f.home, homeName, "text-right")}
            {([[home, setHome, homeName], [away, setAway, awayName]] as const).map(([v, set, n], i) => (
              <input key={i} aria-label={`${n} goals`} value={v} autoFocus={i === 0} required inputMode="numeric" pattern="[0-9]{1,2}" maxLength={2}
                onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
                className="h-11 w-11 shrink-0 rounded-xl border border-ink-600 bg-ink-900 text-center text-lg font-black outline-none focus:border-pitch" />
            ))}
            {team(f.away, awayName, "text-left")}
          </div>
          {level && (
            <div className="flex items-center justify-center gap-2 text-xs">
              <span className="text-white/50">Penalties:</span>
              {([["home", homeName], ["away", awayName]] as const).map(([side, n]) => (
                <button key={side} type="button" aria-pressed={pens === side} onClick={() => setPens(side)}
                  className={`min-h-[36px] rounded-full border px-3 font-semibold ${pens === side ? "border-pitch bg-pitch/15 text-pitch" : "border-ink-600 text-white/60"}`}>
                  {n}
                </button>
              ))}
            </div>
          )}
          <div className="flex justify-center gap-4 text-sm">
            <button type="submit" disabled={pending} className="min-h-[40px] rounded-full bg-pitch px-5 font-bold text-ink-900">{pending ? "Saving…" : "Save"}</button>
            {saved && <button type="button" disabled={pending} className="text-white/50 underline" onClick={() => save(null, null, null)}>Clear score</button>}
            <button type="button" className="text-white/50 underline" onClick={() => setEditing(false)}>Close</button>
          </div>
          {error && <p role="alert" className="text-center text-sm text-red-400">{error}</p>}
        </form>
      ) : (
        <div className="mt-0.5 flex items-center gap-2">
          {team(f.home, homeName, "text-right")}
          {ready ? (
            <button type="button" onClick={open} aria-label={`${saved ? "Change" : "Enter"} score: ${homeName} v ${awayName}`}
              className={`min-h-[40px] min-w-[68px] shrink-0 rounded-xl border px-2 text-sm font-black ${saved ? "border-ink-600 bg-ink-900 text-white" : "border-pitch/50 bg-pitch/10 text-pitch"}`}>
              {saved ? score : "Score"}
            </button>
          ) : (
            <span className={`min-w-[52px] shrink-0 text-center text-sm font-black ${saved ? "" : "text-white/30"}`}>{score}</span>
          )}
          {team(f.away, awayName, "text-left")}
        </div>
      )}
      {!editing && f.pens && saved && (
        <p className="mt-0.5 text-center text-[11px] text-white/50">{f.pens === "home" ? homeName : awayName} won on penalties</p>
      )}
    </li>
  );
}
