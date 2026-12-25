"use client";

import { useState } from "react";
import {
  addTeam, cancelTournament, clearFixtures, makeFixtures, removeTeam, renameTeam, setListed, setTeamPaid,
} from "@/server/actions/tournament";
import { formatProblem } from "@/lib/tournament";
import { tournamentShare, type TeamView, type TournamentView } from "@/lib/tournamentView";
import { track } from "@/lib/analytics";
import { TournamentForm } from "./TournamentForm";
import { useRun } from "./useRun";

const box = "rounded-2xl border border-ink-700 bg-ink-800/60 p-4";
const h3 = "text-sm font-bold uppercase tracking-wide text-white/50";

/** Is it in everyone's feed? One tap to change it. */
export function FeedPanel({ t }: { t: TournamentView }) {
  const { pending, error, run } = useRun();
  return (
    <section className={`rounded-2xl border p-4 ${t.listed ? "border-ink-700 bg-ink-800/60" : "border-electric/50 bg-electric/10"}`}>
      <h3 className="font-bold">{t.listed ? "✓ In the feed" : "Not in the feed"}</h3>
      <p className="mt-1 text-sm text-white/70">
        {t.listed ? "Any player on 5sFindr can find it." : "Only people with your link can find this tournament."}
      </p>
      <button type="button" disabled={pending} onClick={() => run(() => setListed(t.slug, !t.listed))}
        className={t.listed ? "mt-2 py-1 text-sm text-white/60 underline" : "btn-primary mt-3 w-full"}>
        {pending ? "Saving…" : t.listed ? "Hide it from the feed" : "Show it in the feed"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
    </section>
  );
}

export function SharePanel({ t, siteUrl }: { t: TournamentView; siteUrl: string }) {
  const [copied, setCopied] = useState(false);
  const { text, whatsappUrl } = tournamentShare(t, siteUrl);
  return (
    <section className="rounded-2xl border border-pitch/30 bg-pitch/5 p-4">
      <h3 className={h3}>Share to your group</h3>
      <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-ink-900/60 p-3 font-sans text-xs leading-relaxed text-white/70">{text}</pre>
      <div className="mt-3 flex gap-2">
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={() => track("share", { via: "whatsapp", what: "tournament" })}
          className="btn-primary flex-1 text-center">
          Share to WhatsApp
        </a>
        <button type="button" className="btn-outline shrink-0 px-4"
          onClick={async () => {
            track("share", { via: "copy", what: "tournament" });
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}>
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
    </section>
  );
}

function TeamRow({ slug, team, canRemove }: { slug: string; team: TeamView; canRemove: boolean }) {
  const [name, setName] = useState<string | null>(null);
  const { pending, error, run } = useRun();
  return (
    <li className="py-2.5">
      {name === null ? (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{team.name}</p>
            <p className="flex flex-wrap gap-x-3 text-xs text-white/45">
              {team.phone && (
                <a className="py-1 text-pitch underline" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${team.phone.replace(/\D/g, "")}`}>
                  WhatsApp {team.captain}
                </a>
              )}
              <button type="button" className="py-1 underline" onClick={() => setName(team.name)}>Rename</button>
              {canRemove && (
                <button type="button" className="py-1 underline" disabled={pending}
                  onClick={() => window.confirm(`Remove ${team.name}?`) && run(() => removeTeam(slug, team.id))}>
                  Remove
                </button>
              )}
            </p>
          </div>
          <button type="button" aria-pressed={!!team.paid} disabled={pending}
            onClick={() => run(() => setTeamPaid(slug, team.id, !team.paid))}
            className={`min-h-[40px] shrink-0 rounded-full border px-3 text-xs font-bold transition ${team.paid ? "border-pitch bg-pitch/15 text-pitch" : "border-ink-600 text-white/50"}`}>
            {team.paid ? "Paid ✓" : "Not paid"}
          </button>
        </div>
      ) : (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(() => renameTeam(slug, team.id, name), () => setName(null)); }}>
          <input aria-label="Team name" className="input-field min-w-0 flex-1" value={name} maxLength={30} required onChange={(e) => setName(e.target.value)} />
          <button type="submit" disabled={pending} className="btn-outline shrink-0 px-4">Save</button>
        </form>
      )}
      {error && <p role="alert" className="mt-1 text-sm text-red-400">{error}</p>}
    </li>
  );
}

/** Teams, payments and the one-tap fixtures. Everything the organiser controls except scores. */
export function OrganizerPanel({ t, venues }: { t: TournamentView; venues: string[] }) {
  const [newTeam, setNewTeam] = useState("");
  const [editing, setEditing] = useState(false);
  const add = useRun();
  const main = useRun();
  const open = t.status === "open";
  const full = t.teams.length >= t.maxTeams;
  const paid = t.teams.filter((x) => x.paid).length;
  const problem = formatProblem(t.teams.length, t.format, t.groups);
  const played = t.fixtures.some((f) => f.homeScore !== null);

  return (
    <>
      <section className={box}>
        <h3 className={h3}>Teams · {t.teams.length} of {t.maxTeams}{t.teams.length > 0 ? ` · ${paid} paid` : ""}</h3>
        <ul className="mt-1 divide-y divide-ink-700">
          {t.teams.map((team) => <TeamRow key={team.id} slug={t.slug} team={team} canRemove={open} />)}
        </ul>
        {open && !full && (
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add.run(() => addTeam(t.slug, t.id, newTeam), () => setNewTeam("")); }}>
            <input aria-label="New team name" className="input-field min-w-0 flex-1" placeholder="Add a team yourself" value={newTeam}
              maxLength={30} required onChange={(e) => setNewTeam(e.target.value)} />
            <button type="submit" disabled={add.pending} className="btn-outline shrink-0 px-4">Add</button>
          </form>
        )}
        {add.error && <p role="alert" className="mt-2 text-sm text-red-400">{add.error}</p>}
      </section>

      {open && (
        <section className="space-y-2 rounded-2xl border border-pitch/30 bg-pitch/5 p-4">
          <h3 className={h3}>Fixtures</h3>
          <p className="text-sm text-white/60">
            {problem
              ? `${problem} You have ${t.teams.length} so far.${t.format === "groups_knockout" ? " Short of teams? Change the format under “Edit details”." : ""}`
              : `Ready with ${t.teams.length} teams. This draws them at random, sets every kick-off time and closes entries.`}
          </p>
          <button type="button" disabled={!!problem || main.pending} className="btn-primary w-full disabled:opacity-50"
            onClick={() => (full || window.confirm(`Start with ${t.teams.length} teams? Entries will close.`)) && main.run(() => makeFixtures(t.slug))}>
            {main.pending ? "Making fixtures…" : "Make the fixtures"}
          </button>
        </section>
      )}

      <section className={`${box} space-y-3`}>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/60">
          <button type="button" className="py-1 underline" onClick={() => setEditing((v) => !v)}>{editing ? "Close editing" : "Edit details"}</button>
          {!open && (
            <button type="button" className="py-1 underline" disabled={main.pending}
              onClick={() => window.confirm(played ? "Clear the fixtures AND every score? This can’t be undone." : "Clear the fixtures and reopen entries?")
                && main.run(() => clearFixtures(t.slug, t.id))}>
              Clear fixtures
            </button>
          )}
          <button type="button" className="py-1 text-red-400 underline" disabled={main.pending}
            onClick={() => window.confirm("Cancel this tournament? This can’t be undone.") && main.run(() => cancelTournament(t.slug, t.id))}>
            Cancel tournament
          </button>
        </div>
        {main.error && <p role="alert" className="text-sm text-red-400">{main.error}</p>}
        {editing && <TournamentForm venues={venues} existing={t} onDone={() => setEditing(false)} />}
      </section>
    </>
  );
}
