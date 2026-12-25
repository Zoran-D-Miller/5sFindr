import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthSettings } from "@/lib/authSettings";
import { champion, groupName, resolveBracket, standings, type ResolvedFixture } from "@/lib/tournament";
import { formatLabel, slotTime, whenLabel, type TournamentView } from "@/lib/tournamentView";
import { AccountSync } from "@/components/auth/AccountSync";
import { signOut } from "@/server/actions/auth";
import { AutoRefresh } from "@/components/tournament/AutoRefresh";
import { FixtureRow } from "@/components/tournament/FixtureRow";
import { MyTeam } from "@/components/tournament/MyTeam";
import { FeedPanel, OrganizerPanel, SharePanel } from "@/components/tournament/OrganizerPanel";
import { TeamEntry } from "@/components/tournament/TeamEntry";
import { SITE_URL } from "@/lib/siteUrl";


const load = cache(async (slug: string): Promise<TournamentView | null> => {
  const { data, error } = await createClient().rpc("get_tournament", { p_slug: slug });
  if (error) throw new Error(`get_tournament: ${error.message}`); // a real fault, not "doesn't exist"
  return data as TournamentView | null;
});

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const t = await load(params.slug);
  if (!t) return { title: "5sFindr" };
  const title = `${t.name} · ${whenLabel(t.startsAt)}`;
  const description = [
    t.venue, `${t.teams.length} of ${t.maxTeams} teams in`, t.entryFee,
    t.status === "live" ? "Fixtures, scores and table." : t.status === "open" ? "Enter your team, no app needed." : "Cancelled",
  ].filter(Boolean).join(" · ");
  return {
    title, description,
    robots: { index: false }, // shared by link only
    openGraph: { title, description, images: [{ url: "https://5sfindr.com/og.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description },
  };
}

const box = "rounded-2xl border border-ink-700 bg-ink-800/60 p-4";
const h2 = "text-sm font-bold uppercase tracking-wide text-white/50";

// Public tournament page: anyone with the link follows it, captains enter a team, the organiser runs it.
export default async function TournamentPage({ params, searchParams }: { params: { slug: string }; searchParams: { new?: string } }) {
  const t = await load(params.slug);
  if (!t) notFound();
  const supabase = createClient();
  const [auth, { data: { user } }, { data: venues }] = await Promise.all([
    getAuthSettings(),
    supabase.auth.getUser(),
    t.isOrganizer
      ? supabase.from("locations").select("name").eq("is_seeded", true).order("name").returns<{ name: string }[]>()
      : Promise.resolve({ data: [] as { name: string }[] }),
  ]);

  const names = Object.fromEntries(t.teams.map((x) => [x.id, x.name]));
  const myTeam = t.teams.find((x) => x.id === t.myTeamId);
  const live = t.status === "live";
  const full = t.teams.length >= t.maxTeams;
  // A cancelled tournament keeps its fixtures in the database, but nobody should turn up or score them.
  const games = live ? resolveBracket(t.teams, t.fixtures) : [];
  const winner = champion(t.teams, games);
  const byTime = (a: ResolvedFixture, b: ResolvedFixture) => a.slot - b.slot || a.pitch - b.pitch;
  const groupGames = games.filter((f) => f.stage === "group").sort(byTime);
  const knockout = games.filter((f) => f.stage !== "group").sort(byTime);
  const tables = t.format === "round_robin" ? [0] : Array.from({ length: t.groups }, (_, i) => i + 1);

  const rows = (list: ResolvedFixture[]) => (
    <ul className="mt-1 divide-y divide-ink-700">
      {list.map((f) => (
        <FixtureRow key={f.id} slug={t.slug} f={f} names={names} canScore={t.isOrganizer} showPitch={t.pitches > 1}
          time={slotTime(t.startsAt, t.matchMin, f.slot)} groupLabel={f.group ? groupName(f.group) : ""} />
      ))}
    </ul>
  );

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-16 pt-8">
      <header className="flex items-center justify-between">
        <Link href="/" className="text-lg font-extrabold tracking-tight">5s<span className="text-pitch">Findr</span></Link>
        {t.isOrganizer && <Link href="/feed" className="text-sm text-white/50 underline">Your games</Link>}
      </header>

      <div className="mt-6 rounded-3xl border border-pitch/30 bg-gradient-to-b from-pitch/10 to-transparent p-5">
        <p className="text-xs font-semibold text-pitch">🏆 5-a-side tournament</p>
        <h1 className="mt-2 break-words text-2xl font-black leading-tight">{t.name}</h1>
        <p className="mt-1 text-sm text-white/60">Run by {t.organizer}</p>
        <dl className="mt-4 space-y-2 text-sm">
          {[
            ["Where", t.venue],
            ["Starts", whenLabel(t.startsAt)],
            ["Format", formatLabel(t)],
            ["Games", `${t.matchMin} min each${t.pitches > 1 ? `, ${t.pitches} pitches` : ""}`],
            ["Entry", t.entryFee ?? "Free"],
            ["Teams", live ? String(t.teams.length) : `${t.teams.length} of ${t.maxTeams}`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-t border-ink-700 pt-2">
              <dt className="shrink-0 text-white/40">{k}</dt>
              <dd className="min-w-0 break-words text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-5 space-y-5">
        {t.status === "cancelled" && (
          <p className="rounded-2xl border border-red-400/40 bg-red-400/10 p-4 text-center font-bold">This tournament is cancelled.</p>
        )}
        {winner && (
          <p className="rounded-2xl border border-pitch bg-pitch/15 p-4 text-center text-lg font-black">🏆 {names[winner]} win it!</p>
        )}
        {searchParams.new === "1" && t.isOrganizer && t.status === "open" && t.teams.length === 0 && (
          <p className="rounded-2xl border border-pitch/40 bg-pitch/10 p-4 text-sm">
            <span className="font-bold">It’s live.</span> Share the link below. Captains enter their own teams, then you tap “Make the fixtures”.
          </p>
        )}

        {myTeam && t.status !== "cancelled" && (
          <MyTeam slug={t.slug} team={myTeam} entryFee={t.entryFee} paymentDetails={t.paymentDetails} canWithdraw={t.status === "open"} />
        )}
        {t.status === "open" && !t.isOrganizer && !myTeam && (
          full
            ? <p className={`${box} text-center text-sm text-white/60`}>All {t.maxTeams} team spots are taken.</p>
            : <TeamEntry slug={t.slug} hasDetails={t.hasDetails} signedIn={!!user} guestOn={auth.anonymous} googleOn={auth.google} />
        )}

        {live && tables.map((g) => (
          <section key={g} className={box}>
            <h2 className={h2}>{groupName(g)}</h2>
            <table className="mt-2 w-full text-sm tabular-nums">
              <thead>
                <tr className="text-[11px] text-white/40">
                  <th scope="col" className="pb-1 text-left font-medium">Team</th>
                  {[["P", "Played"], ["W", "Won"], ["D", "Drawn"], ["L", "Lost"], ["GD", "Goal difference"], ["Pts", "Points"]].map(([s, full]) => (
                    <th key={s} scope="col" className="w-8 pb-1 text-center font-medium"><abbr title={full} className="no-underline">{s}</abbr></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {standings(t.teams, t.fixtures, g).map((r, i) => (
                  <tr key={r.teamId} className="border-t border-ink-700">
                    <th scope="row" className={`break-words py-2 pr-2 text-left font-semibold ${g > 0 && i < 2 && r.played > 0 ? "text-pitch" : ""}`}>{i + 1}. {names[r.teamId]}</th>
                    <td className="text-center">{r.played}</td>
                    <td className="text-center">{r.won}</td>
                    <td className="text-center">{r.drawn}</td>
                    <td className="text-center">{r.lost}</td>
                    <td className="text-center">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                    <td className="text-center font-black">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
        {live && (
          <p className="px-1 text-xs text-white/40">
            {t.format === "groups_knockout" ? "Top 2 in each group go through. " : ""}
            Level on points: goal difference, goals scored, results between them, then the order of the draw.
          </p>
        )}

        {groupGames.length > 0 && (
          <section className={box}>
            <h2 className={h2}>Games</h2>
            {t.isOrganizer && <p className="mt-1 text-xs text-white/45">Tap “Score” to enter a result. No-show? Enter it as 3–0.</p>}
            {rows(groupGames)}
          </section>
        )}
        {knockout.length > 0 && (
          <section className={box}>
            <h2 className={h2}>Knockout</h2>
            {rows(knockout)}
          </section>
        )}

        {t.isOrganizer && t.status !== "cancelled" && (
          <>
            <FeedPanel t={t} />
            <SharePanel t={t} siteUrl={SITE_URL} />
            <OrganizerPanel t={t} venues={(venues ?? []).map((v) => v.name)} />
          </>
        )}
        {!t.isOrganizer && !live && t.teams.length > 0 && (
          <section className={box}>
            <h2 className={h2}>Teams in</h2>
            <ol className="mt-2 list-inside list-decimal space-y-1 text-sm">
              {t.teams.map((x) => <li key={x.id} className="break-words font-semibold">{x.name}</li>)}
            </ol>
          </section>
        )}
        {!t.isOrganizer && (
          <p className="pt-2 text-center text-xs text-white/40">
            Run your own, free: <Link href="/organise?for=tournament" className="text-pitch underline">start a tournament</Link>
          </p>
        )}
      </div>
      {user && !user.is_anonymous && (
        <form action={signOut} className="mt-6 break-words text-center text-xs text-white/50">
          Logged in as {user.email} · <button type="submit" className="py-1 underline">Sign out</button>
        </form>
      )}
      <AccountSync userId={user?.id ?? null} />
      {live && !t.isOrganizer && !winner && <AutoRefresh />}
    </main>
  );
}
