"use server";

import { randomInt } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient as createSupabase } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { friendlyRpcError as friendly } from "@/lib/rpcErrors";
import { toE164 } from "@/lib/phone";
import { formatProblem, makeDraw, MAX_TEAMS, MIN_TEAMS, type Side } from "@/lib/tournament";
import type { TournamentInput, TournamentView } from "@/lib/tournamentView";

export type Result = { ok: boolean; error?: string };

// Bump when the consent wording in TeamEntry.tsx or /privacy changes.
const CONSENT_VERSION = "team-entry-2026-12";

// The page can be out of date: someone logs in to another account in a second
// tab, then taps a button here. Say which account they're on.
async function explain(message: string): Promise<string> {
  if (!message.includes("NOT_ORGANIZER")) return friendly(message);
  const { data: { user } } = await createClient().auth.getUser();
  return `You’re logged in as ${user?.email ?? "a guest"}. Log in with the account that made this tournament.`;
}

// Every rule (who may do what, limits, score order) is enforced in the database functions of migration 0033.
async function call(slug: string, fn: string, args: Record<string, unknown>): Promise<Result> {
  const { error } = await createClient().rpc(fn, args);
  if (error) {
    console.error(`[tournament] ${fn}:`, error.message);
    return { ok: false, error: await explain(error.message) };
  }
  revalidatePath(`/t/${slug}`);
  return { ok: true };
}

/** Create (existing = null) or edit. Creating redirects to the tournament's page. */
export async function saveTournament(
  existing: { id: string; slug: string } | null,
  input: TournamentInput,
): Promise<Result> {
  const starts = new Date(input.startsAtIso);
  if (!input.name.trim()) return { ok: false, error: "Give the tournament a name." };
  if (!input.venue.trim()) return { ok: false, error: "Say where it is." };
  if (Number.isNaN(starts.getTime())) return { ok: false, error: "Pick a date and kickoff time." };
  if (!(input.maxTeams >= MIN_TEAMS && input.maxTeams <= MAX_TEAMS))
    return { ok: false, error: `Pick ${MIN_TEAMS} to ${MAX_TEAMS} teams.` };
  const problem = formatProblem(input.maxTeams, input.format, input.groups);
  if (problem) return { ok: false, error: problem };

  const { data: slug, error } = await createClient().rpc("save_tournament", {
    p_id: existing?.id ?? null,
    p_name: input.name.slice(0, 60),
    p_venue: input.venue.slice(0, 80),
    p_starts_at: starts.toISOString(),
    p_max_teams: input.maxTeams,
    p_format: input.format,
    p_group_count: input.format === "round_robin" ? 0 : input.groups,
    p_match_min: input.matchMin,
    p_pitches: input.pitches,
    p_entry_fee: input.entryFee.slice(0, 60),
    p_payment_details: input.paymentDetails.slice(0, 300),
    p_listed: input.listed,
  });
  if (error) {
    console.error("[tournament] save_tournament:", error.message);
    return { ok: false, error: await explain(error.message) };
  }
  revalidatePath(`/t/${slug}`);
  if (!existing) redirect(`/t/${slug}?new=1`);
  return { ok: true };
}

/**
 * A captain enters a team without an account: anonymous sign-in, name + WhatsApp + consent, then the team.
 * Same path as guestJoin() in guest.ts. `details` is left out when they're already on file.
 */
export async function enterTeam(
  slug: string,
  teamName: string,
  details?: { name: string; phone: string; consent: boolean },
): Promise<Result> {
  if (!teamName.trim()) return { ok: false, error: "Give your team a name." };
  const name = details?.name.trim().replace(/\s+/g, " ") ?? "";
  const phone = details ? toE164(details.phone) : null;
  if (details) {
    if (!name || name.length > 40) return { ok: false, error: "Add your first name." };
    if (!phone) return { ok: false, error: "That WhatsApp number doesn’t look right." };
    if (!details.consent) return { ok: false, error: "Tick the box so the organiser can add you." };
  }

  const supabase = createClient();
  let { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.session) {
      console.error("[enterTeam] anonymous sign-in failed:", error?.message);
      return { ok: false, error: "Couldn’t add you just now. Refresh the page and try again." };
    }
    session = data.session;
  }

  // Use the fresh token explicitly: cookies written in this request can't be read back in it.
  const db = createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${session.access_token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (details) {
    const saved = await db.rpc("save_guest_details", { p_name: name, p_phone: phone, p_consent_version: CONSENT_VERSION });
    if (saved.error) return { ok: false, error: friendly(saved.error.message) };
  }
  const { error } = await db.rpc("enter_tournament", { p_slug: slug, p_team_name: teamName });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath(`/t/${slug}`);
  return { ok: true };
}

export async function addTeam(slug: string, id: string, name: string) {
  return call(slug, "add_tournament_team", { p_id: id, p_team_name: name });
}
export async function renameTeam(slug: string, teamId: string, name: string) {
  return call(slug, "rename_tournament_team", { p_team_id: teamId, p_name: name });
}
export async function removeTeam(slug: string, teamId: string) {
  return call(slug, "remove_tournament_team", { p_team_id: teamId });
}
export async function setTeamPaid(slug: string, teamId: string, paid: boolean) {
  return call(slug, "set_team_paid", { p_team_id: teamId, p_paid: paid });
}
export async function setScore(slug: string, fixtureId: string, home: number | null, away: number | null, pens: Side | null) {
  return call(slug, "set_fixture_score", { p_fixture_id: fixtureId, p_home: home, p_away: away, p_pens: pens });
}
export async function clearFixtures(slug: string, id: string) {
  return call(slug, "clear_fixtures", { p_id: id });
}
export async function cancelTournament(slug: string, id: string) {
  return call(slug, "cancel_tournament", { p_id: id });
}

/** Show it in, or hide it from, everyone's feed. Everything else stays as it is. */
export async function setListed(slug: string, listed: boolean): Promise<Result> {
  const { data } = await createClient().rpc("get_tournament", { p_slug: slug });
  const t = data as TournamentView | null;
  if (!t?.isOrganizer) return { ok: false, error: await explain("NOT_ORGANIZER") };
  const res = await call(slug, "save_tournament", {
    p_id: t.id, p_name: t.name, p_venue: t.venue, p_starts_at: t.startsAt, p_max_teams: t.maxTeams, p_format: t.format,
    p_group_count: t.groups, p_match_min: t.matchMin, p_pitches: t.pitches, p_entry_fee: t.entryFee,
    p_payment_details: t.paymentDetails, p_listed: listed,
  });
  if (res.ok) revalidatePath("/feed");
  return res;
}

/** One tap: random draw, all fixtures, kick-off order. Closes entries. */
export async function makeFixtures(slug: string): Promise<Result> {
  const { data } = await createClient().rpc("get_tournament", { p_slug: slug });
  const t = data as TournamentView | null;
  if (!t?.isOrganizer) return { ok: false, error: await explain("NOT_ORGANIZER") };
  const problem = formatProblem(t.teams.length, t.format, t.groups);
  if (problem) return { ok: false, error: problem };

  const ids = t.teams.map((x) => x.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const { teams, fixtures } = makeDraw(ids, t.format, t.groups, t.pitches);
  return call(slug, "save_fixtures", { p_id: t.id, p_teams: teams, p_fixtures: fixtures });
}
