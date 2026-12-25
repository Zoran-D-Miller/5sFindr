"use client";

import { useState } from "react";
import { saveTournament } from "@/server/actions/tournament";
import { formatProblem, turnsNeeded, type TournamentFormat } from "@/lib/tournament";
import { slotTime, type TournamentView } from "@/lib/tournamentView";
import { track } from "@/lib/analytics";
import { useRun } from "./useRun";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-white/70">{label}</span>
      <span className="mt-2 block">{children}</span>
      {hint && <span className="mt-1 block text-xs text-white/40">{hint}</span>}
    </label>
  );
}

function Chips<T extends string | number>({ label, value, options, onChange, disabled, hint }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void; disabled?: boolean; hint?: string;
}) {
  return (
    <fieldset disabled={disabled} className="disabled:opacity-50">
      <legend className="text-sm font-medium text-white/70">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className={`min-h-[40px] min-w-[44px] rounded-full border px-4 py-1.5 text-sm font-medium transition ${
              value === key ? "border-pitch bg-pitch/15 text-pitch" : "border-ink-600 text-white/60 hover:border-white/30"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
      {hint && <p className="mt-1 text-xs text-white/40">{hint}</p>}
    </fieldset>
  );
}

const toLocalInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

type FormatKey = "all" | "2" | "4";

/** Create a tournament, or edit one (existing). Teams, format and pitches lock once fixtures exist. */
export function TournamentForm({ venues, existing, onDone }: {
  venues: string[];
  existing?: TournamentView;
  onDone?: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [venue, setVenue] = useState(existing?.venue ?? "");
  const [starts, setStarts] = useState(existing ? toLocalInput(new Date(existing.startsAt)) : "");
  const [maxTeams, setMaxTeams] = useState(existing?.maxTeams ?? 8);
  const [formatKey, setFormatKey] = useState<FormatKey>(
    existing ? (existing.format === "round_robin" ? "all" : (String(existing.groups) as FormatKey)) : "2",
  );
  const [matchMin, setMatchMin] = useState(existing?.matchMin ?? 15);
  const [pitches, setPitches] = useState(existing?.pitches ?? 1);
  const [entryFee, setEntryFee] = useState(existing?.entryFee ?? "");
  const [paymentDetails, setPaymentDetails] = useState(existing?.paymentDetails ?? "");
  const [listed, setListed] = useState(existing?.listed ?? true);
  const { pending, error, setError, run } = useRun();

  const locked = existing?.status === "live";
  const format: TournamentFormat = formatKey === "all" ? "round_robin" : "groups_knockout";
  const groups = formatKey === "all" ? 0 : Number(formatKey);
  const problem = formatProblem(maxTeams, format, groups);
  const minutes = turnsNeeded(maxTeams, format, groups, pitches) * matchMin;
  const startsAt = starts ? new Date(starts) : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!startsAt || Number.isNaN(startsAt.getTime())) return setError("Pick a date and kickoff time.");
    run(
      () => {
        if (!existing) track("post_tournament");
        return saveTournament(existing ? { id: existing.id, slug: existing.slug } : null, {
          name, venue, startsAtIso: startsAt.toISOString(), maxTeams, format, groups, matchMin, pitches, entryFee, paymentDetails, listed,
        });
      },
      onDone,
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Field label="Tournament name">
        <input className="input-field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required
          placeholder="e.g. Summer Fives Cup" />
      </Field>
      <Field label="Where">
        <input className="input-field" value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={80} required
          list="tournament-venues" placeholder="Field or court" />
        <datalist id="tournament-venues">{venues.map((v) => <option key={v} value={v} />)}</datalist>
      </Field>
      <Field label="Date and first kickoff">
        <input type="datetime-local" className="input-field" value={starts} onChange={(e) => setStarts(e.target.value)} required
          min={existing ? undefined : toLocalInput(new Date())} />
      </Field>

      {locked && (
        <p className="rounded-2xl border border-ink-700 bg-ink-800 px-4 py-3 text-xs text-white/60">
          Fixtures are made, so teams, format and pitches are locked. To change them, clear the fixtures first.
        </p>
      )}
      <Field label="Number of teams (4 to 16)" hint="You can start with fewer if some don’t enter.">
        <select className="input-field disabled:opacity-50" value={maxTeams} disabled={locked}
          onChange={(e) => setMaxTeams(Number(e.target.value))}>
          {Array.from({ length: 13 }, (_, i) => i + 4).map((n) => <option key={n} value={n}>{n} teams</option>)}
        </select>
      </Field>
      <Chips<FormatKey> label="Format" value={formatKey} onChange={setFormatKey} disabled={locked}
        options={[["all", "Everyone plays everyone"], ["2", "2 groups + knockout"], ["4", "4 groups + knockout"]]}
        hint={formatKey === "all" ? "Top of the table wins." : "Top 2 in each group go through."} />
      <Chips<number> label="Pitches" value={pitches} onChange={setPitches} disabled={locked}
        options={[[1, "1"], [2, "2"], [3, "3"], [4, "4"]]} />
      <Field label="Minutes per game" hint="Count the changeover too: the next game kicks off this many minutes later.">
        <select className="input-field" value={matchMin} onChange={(e) => setMatchMin(Number(e.target.value))}>
          {[8, 10, 12, 15, 20, 25, 30, 40, 50, 60].map((n) => <option key={n} value={n}>{n} minutes</option>)}
        </select>
      </Field>

      <p className={`rounded-2xl border px-4 py-3 text-sm ${problem || minutes > 600 ? "border-electric/40 bg-electric/10 text-white/80" : "border-pitch/20 bg-pitch/5 text-white/70"}`}>
        {problem ??
          `With ${maxTeams} teams it takes about ${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}` +
          (startsAt && !Number.isNaN(startsAt.getTime()) && minutes <= 600 ? `, finishing around ${slotTime(startsAt.toISOString(), minutes, 1)}.` : ".") +
          (minutes > 600 ? " That’s too long for one day: add pitches, shorten games or use groups." : "")}
      </p>

      <Field label="Entry fee (optional)">
        <input className="input-field" value={entryFee} onChange={(e) => setEntryFee(e.target.value)} maxLength={60}
          placeholder="e.g. R400 per team" />
      </Field>
      <Field label="How teams pay you (optional)" hint="Only captains who’ve entered see this. 5sFindr never takes the money.">
        <textarea className="input-field" rows={3} value={paymentDetails} onChange={(e) => setPaymentDetails(e.target.value)}
          maxLength={300} placeholder="SnapScan link, or bank + account number + branch code" />
      </Field>

      <fieldset className="rounded-2xl border border-pitch/40 bg-pitch/5 p-4">
        <legend className="px-1 text-base font-bold">Who can find it?</legend>
        <div className="space-y-2">
          {([[true, "Everyone: show it in the feed", "Any player on 5sFindr can see it and enter a team."],
            [false, "Only people with my link", "It won’t be in the feed. You share the link yourself."]] as const).map(([value, title, text]) => (
            <label key={title} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${listed === value ? "border-pitch bg-pitch/10" : "border-ink-600"}`}>
              <input type="radio" name="listed" checked={listed === value} onChange={() => setListed(value)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-pitch" />
              <span>
                <span className="block text-sm font-bold">{title}</span>
                <span className="mt-0.5 block text-xs text-white/60">{text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button type="submit" disabled={pending || !!problem} className="btn-primary w-full disabled:opacity-60">
        {pending ? "Saving…" : existing ? "Save changes" : "Create tournament"}
      </button>
    </form>
  );
}
