// Tournaments: fixtures, standings and the knockout bracket. Pure functions only (no DB, no clock), tested in
// tests/tournament.test.mjs. Standings and the bracket are never stored: they are worked out from the scores on
// every page load, so correcting a score corrects everything after it.

export type TournamentFormat = "round_robin" | "groups_knockout";
export type Stage = "group" | "qf" | "sf" | "final";
export type Side = "home" | "away";

export const MIN_TEAMS = 4;
export const MAX_TEAMS = 16;
/** Two go through from each group, so a group needs at least 3 teams to mean anything. */
export const MIN_PER_GROUP = 3;

/** One game as planned. slot = 0-based turn (kickoff = start + slot × minutes per game), pitch = 1-based. */
export interface PlannedFixture {
  stage: Stage;
  /** 0 = round robin, 1–4 = Group A–D. 0 for knockout games. */
  group: number;
  /** Position within the stage, 1-based (QF 1, QF 2…). */
  n: number;
  slot: number;
  pitch: number;
  /** Null for knockout games: worked out from results. */
  home: string | null;
  away: string | null;
}

export interface PlayedFixture extends PlannedFixture {
  id: string;
  homeScore: number | null;
  awayScore: number | null;
  /** Who won on penalties (level knockout games only). */
  pens: Side | null;
}

export interface TeamRef {
  id: string;
  group: number;
  /** Position in the draw, used as the last tie-breaker. */
  seed: number;
}

export interface Row {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
}

export interface Draw {
  teams: TeamRef[];
  fixtures: PlannedFixture[];
}

export const groupName = (g: number) => (g > 0 ? `Group ${"ABCD"[g - 1]}` : "Table");

/** Why this many teams can't play this format, or null when they can. */
export function formatProblem(teamCount: number, format: TournamentFormat, groups: number): string | null {
  if (format === "round_robin") {
    return teamCount < 3 ? "You need at least 3 teams." : null;
  }
  const need = groups * MIN_PER_GROUP;
  return teamCount < need
    ? `${groups} groups need at least ${need} teams.`
    : null;
}

/** Circle method: every pair meets once, each team plays at most once a round. Odd counts get a bye. */
export function roundRobin(ids: string[]): [string, string][][] {
  const ring: (string | null)[] = ids.length % 2 ? [...ids, null] : [...ids];
  const n = ring.length;
  const rounds: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const round: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = ring[i];
      const b = ring[n - 1 - i];
      if (a === null || b === null) continue; // bye
      round.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(round);
    ring.splice(1, 0, ring.pop()!); // keep the first fixed, turn the rest
  }
  return rounds;
}

/**
 * Draw order in, full plan out. `ids` must already be shuffled: teams are dealt into groups in that order, and
 * the same order is the final tie-breaker.
 */
export function makeDraw(ids: string[], format: TournamentFormat, groups: number, pitches: number): Draw {
  const groupCount = format === "groups_knockout" ? groups : 1;
  const teams: TeamRef[] = ids.map((id, i) => ({
    id,
    seed: i + 1,
    group: format === "groups_knockout" ? (i % groupCount) + 1 : 0,
  }));

  // Group games, round by round across all groups.
  const perGroup = Array.from({ length: groupCount }, (_, g) =>
    roundRobin(ids.filter((_, i) => i % groupCount === g)),
  );
  const queue: { group: number; home: string; away: string }[] = [];
  for (let r = 0; r < Math.max(...perGroup.map((g) => g.length)); r++) {
    perGroup.forEach((rounds, g) =>
      (rounds[r] ?? []).forEach(([home, away]) =>
        queue.push({ group: format === "groups_knockout" ? g + 1 : 0, home, away }),
      ),
    );
  }

  // Fill the pitches turn by turn. Nobody plays twice in a turn; teams that just played wait if others can go.
  const fixtures: PlannedFixture[] = [];
  let slot = 0;
  let last = new Set<string>();
  while (queue.length) {
    const busy = new Set<string>();
    for (let pitch = 1; pitch <= pitches && queue.length; pitch++) {
      let best = -1;
      let bestTired = 3;
      for (let i = 0; i < queue.length && bestTired > 0; i++) {
        const { home, away } = queue[i];
        if (busy.has(home) || busy.has(away)) continue;
        const tired = Number(last.has(home)) + Number(last.has(away));
        if (tired < bestTired) {
          best = i;
          bestTired = tired;
        }
      }
      if (best < 0) break;
      const [game] = queue.splice(best, 1);
      busy.add(game.home);
      busy.add(game.away);
      fixtures.push({ stage: "group", n: fixtures.length + 1, slot, pitch, ...game });
    }
    last = busy;
    slot++;
  }

  if (format === "groups_knockout") {
    const stages: [Stage, number][] = groups === 4 ? [["qf", 4], ["sf", 2], ["final", 1]] : [["sf", 2], ["final", 1]];
    for (const [stage, count] of stages) {
      for (let i = 0; i < count; i++) {
        fixtures.push({
          stage, group: 0, n: i + 1, home: null, away: null,
          slot: slot + Math.floor(i / pitches), pitch: (i % pitches) + 1,
        });
      }
      slot += Math.ceil(count / pitches);
    }
  }
  return { teams, fixtures };
}

/** How many turns the whole thing takes, for "finishes about…". 0 if the format doesn't fit. */
export function turnsNeeded(teamCount: number, format: TournamentFormat, groups: number, pitches: number): number {
  if (formatProblem(teamCount, format, groups)) return 0;
  const { fixtures } = makeDraw(Array.from({ length: teamCount }, (_, i) => String(i)), format, groups, pitches);
  return Math.max(...fixtures.map((f) => f.slot)) + 1;
}

const scored = (f: PlayedFixture) => f.homeScore !== null && f.awayScore !== null;

function tally(ids: string[], fixtures: PlayedFixture[]): Map<string, Row> {
  const rows = new Map<string, Row>(
    ids.map((teamId) => [teamId, { teamId, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 }]),
  );
  const add = (row: Row, gf: number, ga: number) => {
    row.played++;
    row.gf += gf;
    row.ga += ga;
    row.gd = row.gf - row.ga;
    if (gf > ga) { row.won++; row.points += 3; }
    else if (gf === ga) { row.drawn++; row.points += 1; }
    else row.lost++;
  };
  for (const f of fixtures) {
    if (f.stage !== "group" || !scored(f)) continue;
    const home = rows.get(f.home ?? "");
    const away = rows.get(f.away ?? "");
    if (!home || !away) continue;
    add(home, f.homeScore!, f.awayScore!);
    add(away, f.awayScore!, f.homeScore!);
  }
  return rows;
}

const overall = (a: Row, b: Row) => b.points - a.points || b.gd - a.gd || b.gf - a.gf;

/** Points, goal difference, goals scored, results between the level teams, then the draw order. */
export function standings(teams: TeamRef[], fixtures: PlayedFixture[], group: number): Row[] {
  const mine = teams.filter((t) => t.group === group);
  const seed = new Map(mine.map((t) => [t.id, t.seed]));
  const rows = [...tally(mine.map((t) => t.id), fixtures).values()].sort(overall);

  const out: Row[] = [];
  for (let i = 0; i < rows.length; ) {
    let j = i + 1;
    while (j < rows.length && overall(rows[i], rows[j]) === 0) j++;
    const level = rows.slice(i, j);
    const between = tally(level.map((r) => r.teamId), fixtures);
    level.sort(
      (a, b) =>
        overall(between.get(a.teamId)!, between.get(b.teamId)!) || seed.get(a.teamId)! - seed.get(b.teamId)!,
    );
    out.push(...level);
    i = j;
  }
  return out;
}

export function winnerOf(f: Pick<PlayedFixture, "home" | "away" | "homeScore" | "awayScore" | "pens">): string | null {
  if (f.homeScore === null || f.awayScore === null) return null;
  if (f.homeScore !== f.awayScore) return f.homeScore > f.awayScore ? f.home : f.away;
  return f.pens === "home" ? f.home : f.pens === "away" ? f.away : null;
}

export interface ResolvedFixture extends PlayedFixture {
  /** Shown until the team is known: "1st Group A", "Winner QF 1". */
  homeLabel: string;
  awayLabel: string;
}

// Teams from the same group can only meet again in the final.
const FIRST_ROUND: Record<number, [[number, number], [number, number]][]> = {
  2: [[[1, 1], [2, 2]], [[2, 1], [1, 2]]],
  4: [[[1, 1], [2, 2]], [[3, 1], [4, 2]], [[2, 1], [1, 2]], [[4, 1], [3, 2]]],
};

/** Every fixture with its knockout teams filled in as far as the results allow. */
export function resolveBracket(teams: TeamRef[], fixtures: PlayedFixture[]): ResolvedFixture[] {
  const groups = Math.max(0, ...teams.map((t) => t.group));
  const placed = new Map<string, string>();
  for (let g = 1; g <= groups; g++) {
    const games = fixtures.filter((f) => f.stage === "group" && f.group === g);
    if (!games.length || !games.every(scored)) continue;
    standings(teams, fixtures, g).slice(0, 2).forEach((r, i) => placed.set(`${g}:${i + 1}`, r.teamId));
  }

  const done = new Map<string, ResolvedFixture>();
  const winner = (stage: Stage, n: number) => {
    const f = done.get(`${stage}:${n}`);
    return f ? winnerOf(f) : null;
  };
  const order: Stage[] = ["group", "qf", "sf", "final"];
  const hasQf = fixtures.some((f) => f.stage === "qf");

  return [...fixtures]
    .sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage) || a.n - b.n)
    .map((f) => {
      let home = f.home;
      let away = f.away;
      let homeLabel = "";
      let awayLabel = "";
      if (f.stage === "qf" || (f.stage === "sf" && !hasQf)) {
        const pair = FIRST_ROUND[groups]?.[f.n - 1];
        if (pair) {
          const label = ([g, place]: [number, number]) => `${place === 1 ? "1st" : "2nd"} ${groupName(g)}`;
          home = placed.get(pair[0].join(":")) ?? null;
          away = placed.get(pair[1].join(":")) ?? null;
          homeLabel = label(pair[0]);
          awayLabel = label(pair[1]);
        }
      } else if (f.stage === "sf" || f.stage === "final") {
        const from: Stage = f.stage === "sf" ? "qf" : "sf";
        const short = from === "qf" ? "QF" : "SF";
        home = winner(from, f.n * 2 - 1);
        away = winner(from, f.n * 2);
        homeLabel = `Winner ${short} ${f.n * 2 - 1}`;
        awayLabel = `Winner ${short} ${f.n * 2}`;
      }
      const out = { ...f, home, away, homeLabel, awayLabel };
      done.set(`${f.stage}:${f.n}`, out);
      return out;
    });
}

/** The winner once everything is played, else null. */
export function champion(teams: TeamRef[], resolved: ResolvedFixture[]): string | null {
  if (!resolved.length) return null;
  const final = resolved.find((f) => f.stage === "final");
  if (final) return winnerOf(final);
  return resolved.every(scored) ? standings(teams, resolved, 0)[0]?.teamId ?? null : null;
}
