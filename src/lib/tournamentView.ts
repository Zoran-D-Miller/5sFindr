import type { PlayedFixture, TeamRef, TournamentFormat } from "@/lib/tournament";

/** What get_tournament(slug) returns (migration 0033). Private fields are only there for people allowed to see them. */
export interface TournamentView {
  id: string;
  slug: string;
  name: string;
  venue: string;
  startsAt: string;
  maxTeams: number;
  format: TournamentFormat;
  groups: number;
  matchMin: number;
  pitches: number;
  entryFee: string | null;
  status: "open" | "live" | "cancelled";
  /** Shown in the feed. */
  listed: boolean;
  organizer: string;
  isOrganizer: boolean;
  myTeamId: string | null;
  hasDetails: boolean;
  /** Organiser and entered captains only. */
  paymentDetails: string | null;
  teams: TeamView[];
  fixtures: PlayedFixture[];
}

export interface TeamView extends TeamRef {
  name: string;
  /** Organiser only (null = added by the organiser). */
  captain?: string | null;
  phone?: string | null;
  /** Organiser: every team. Captain: their own. */
  paid?: boolean;
}

/** A listed tournament in the feed that I'm not part of. */
export interface OpenTournament {
  slug: string;
  name: string;
  venue: string;
  starts_at: string;
  status: "open" | "live";
  teams: number;
  max_teams: number;
  entry_fee: string | null;
}

export interface MyTournament {
  slug: string;
  name: string;
  venue: string;
  starts_at: string;
  status: "open" | "live";
  teams: number;
  max_teams: number;
  is_organizer: boolean;
}

export interface TournamentInput {
  name: string;
  venue: string;
  startsAtIso: string;
  maxTeams: number;
  format: TournamentFormat;
  groups: number;
  matchMin: number;
  pitches: number;
  entryFee: string;
  paymentDetails: string;
  listed: boolean;
}

const ZA = { timeZone: "Africa/Johannesburg", hour12: false } as const;

/** "Sat 9 Jan, 09:00" */
export const whenLabel = (iso: string) =>
  new Date(iso).toLocaleString("en-ZA", { ...ZA, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Kick-off of a turn: "09:45". */
export const slotTime = (startsAtIso: string, matchMin: number, slot: number) =>
  new Date(new Date(startsAtIso).getTime() + slot * matchMin * 60_000)
    .toLocaleTimeString("en-ZA", { ...ZA, hour: "2-digit", minute: "2-digit" });

export const formatLabel = (t: { format: TournamentFormat; groups: number }) =>
  t.format === "round_robin" ? "Everyone plays everyone" : `${t.groups} groups, then knockout`;

/** WhatsApp message, laid out like the lists people already post in their groups. */
export function tournamentShare(t: TournamentView, siteUrl: string): { text: string; whatsappUrl: string } {
  const link = `${siteUrl}/t/${t.slug}`;
  const left = t.maxTeams - t.teams.length;
  const text = [
    `🏆 ${[t.name, whenLabel(t.startsAt), t.venue, t.entryFee].filter(Boolean).join(" · ")}`,
    ...t.teams.map((x, i) => `${i + 1}. ${x.name}`),
    t.status === "live"
      ? `Fixtures, scores and table → ${link}`
      : left > 0
        ? `${left} team spot${left === 1 ? "" : "s"} left. Enter your team → ${link}`
        : `Full. Follow it here → ${link}`,
  ].join("\n");
  return { text, whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}` };
}
