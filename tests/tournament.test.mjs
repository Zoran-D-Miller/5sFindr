// npm test (Node 22+, no test framework needed).
import test from "node:test";
import assert from "node:assert/strict";
import {
  champion, formatProblem, makeDraw, resolveBracket, roundRobin, standings, turnsNeeded, winnerOf,
} from "../src/lib/tournament.ts";

const ids = (n) => Array.from({ length: n }, (_, i) => `t${i + 1}`);
const played = (fixtures, score = () => [null, null]) =>
  fixtures.map((f, i) => {
    const [homeScore, awayScore, pens = null] = score(f, i);
    return { ...f, id: `f${i}`, homeScore, awayScore, pens };
  });
const game = (home, away, homeScore, awayScore, group = 0) => ({
  id: `${home}${away}`, stage: "group", group, n: 1, slot: 0, pitch: 1, home, away, homeScore, awayScore, pens: null,
});
const refs = (names, group = 0) => names.map((id, i) => ({ id, group, seed: i + 1 }));

test("round robin: every pair meets once, one game a round, byes for odd counts", () => {
  for (let n = 3; n <= 16; n++) {
    const rounds = roundRobin(ids(n));
    const pairs = rounds.flat().map((p) => [...p].sort().join("-"));
    assert.equal(pairs.length, (n * (n - 1)) / 2, `${n} teams`);
    assert.equal(new Set(pairs).size, pairs.length);
    assert.equal(rounds.length, n % 2 ? n : n - 1);
    for (const r of rounds) assert.equal(new Set(r.flat()).size, r.length * 2);
    if (n % 2) for (const r of rounds) assert.equal(r.length, (n - 1) / 2, "one team rests each round");
  }
});

test("schedule: no team or pitch is double-booked, every size, format and pitch count", () => {
  for (let n = 3; n <= 16; n++)
    for (const [format, groups] of [["round_robin", 0], ["groups_knockout", 2], ["groups_knockout", 4]])
      for (let pitches = 1; pitches <= 4; pitches++) {
        if (formatProblem(n, format, groups)) continue;
        const { teams, fixtures } = makeDraw(ids(n), format, groups, pitches);
        assert.equal(teams.length, n);
        const seen = new Set();
        for (const f of fixtures) {
          assert.ok(f.pitch >= 1 && f.pitch <= pitches);
          for (const key of [`p${f.pitch}`, f.home, f.away].filter(Boolean)) {
            assert.ok(!seen.has(`${f.slot}:${key}`), `clash ${n}/${format}/${groups}/${pitches}`);
            seen.add(`${f.slot}:${key}`);
          }
        }
        const lastSlot = (s) => Math.max(...fixtures.filter((f) => f.stage === s).map((f) => f.slot));
        const firstSlot = (s) => Math.min(...fixtures.filter((f) => f.stage === s).map((f) => f.slot));
        const stages = ["group", "qf", "sf", "final"].filter((s) => fixtures.some((f) => f.stage === s));
        for (let i = 1; i < stages.length; i++) assert.ok(firstSlot(stages[i]) > lastSlot(stages[i - 1]));
        assert.equal(turnsNeeded(n, format, groups, pitches), Math.max(...fixtures.map((f) => f.slot)) + 1);
      }
});

test("groups are even to within one team", () => {
  const { teams } = makeDraw(ids(7), "groups_knockout", 2, 1);
  assert.deepEqual([1, 2].map((g) => teams.filter((t) => t.group === g).length), [4, 3]);
});

test("too few teams for the format is refused", () => {
  assert.ok(formatProblem(2, "round_robin", 0));
  assert.equal(formatProblem(3, "round_robin", 0), null);
  assert.ok(formatProblem(5, "groups_knockout", 2));
  assert.equal(formatProblem(6, "groups_knockout", 2), null);
  assert.ok(formatProblem(11, "groups_knockout", 4));
  assert.equal(turnsNeeded(5, "groups_knockout", 2, 1), 0);
});

test("standings: points, then goal difference, then goals scored; unplayed games ignored", () => {
  const t = refs(["a", "b", "c", "d"]);
  const rows = standings(t, [game("a", "b", 1, 0), game("c", "d", 3, 0), game("a", "c", null, null)], 0);
  assert.deepEqual(rows.map((r) => r.teamId), ["c", "a", "b", "d"]);
  assert.deepEqual(rows[0], { teamId: "c", played: 1, won: 1, drawn: 0, lost: 0, gf: 3, ga: 0, gd: 3, points: 3 });
  const gf = standings(t, [game("a", "b", 1, 1), game("c", "d", 2, 2)], 0);
  assert.deepEqual(gf.map((r) => r.teamId), ["c", "d", "a", "b"]);
});

test("standings: level on everything goes to the result between them, then the draw", () => {
  const t = refs(["a", "b", "c", "d"]);
  // a and b both finish on 3 pts, 2-2. b beat a.
  const rows = standings(t, [game("a", "b", 0, 1), game("a", "c", 2, 1), game("b", "d", 1, 2)], 0);
  const order = rows.map((r) => r.teamId);
  assert.ok(order.indexOf("b") < order.indexOf("a"));
  // three-way circle, all 1-0: nothing separates them, so the draw order does
  const circle = standings(refs(["a", "b", "c"]), [game("a", "b", 1, 0), game("b", "c", 1, 0), game("c", "a", 1, 0)], 0);
  assert.deepEqual(circle.map((r) => r.teamId), ["a", "b", "c"]);
});

test("bracket: knockout waits for the groups, then follows results", () => {
  const { teams, fixtures } = makeDraw(ids(8), "groups_knockout", 2, 2);
  const waiting = resolveBracket(teams, played(fixtures));
  const sf = waiting.find((f) => f.stage === "sf");
  assert.equal(sf.home, null);
  assert.equal(sf.homeLabel, "1st Group A");
  assert.equal(waiting.at(-1).homeLabel, "Winner SF 1");
  assert.equal(champion(teams, waiting), null);

  // Lower number always wins 2-0: group A = t1,t3,t5,t7; group B = t2,t4,t6,t8.
  const num = (id) => Number(id.slice(1));
  const afterGroups = resolveBracket(teams, played(fixtures, (f) =>
    f.stage === "group" ? (num(f.home) < num(f.away) ? [2, 0] : [0, 2]) : [null, null]));
  assert.deepEqual(afterGroups.filter((f) => f.stage === "sf").map((f) => [f.home, f.away]), [["t1", "t4"], ["t2", "t3"]]);

  // SF 1 on penalties to the away side, SF 2 to the home side, final 1-0.
  const all = resolveBracket(teams, played(fixtures, (f) => {
    if (f.stage === "group") return num(f.home) < num(f.away) ? [2, 0] : [0, 2];
    if (f.stage === "sf") return f.n === 1 ? [1, 1, "away"] : [3, 1];
    return [1, 0];
  }));
  assert.deepEqual([all.at(-1).home, all.at(-1).away], ["t4", "t2"]);
  assert.equal(champion(teams, all), "t4");
});

test("four groups: quarter-finals, and group-mates only meet again in the final", () => {
  const { teams, fixtures } = makeDraw(ids(12), "groups_knockout", 4, 2);
  const num = (id) => Number(id.slice(1));
  const r = resolveBracket(teams, played(fixtures, (f) =>
    f.stage === "group" ? (num(f.home) < num(f.away) ? [1, 0] : [0, 1]) : [1, 0]));
  assert.equal(r.filter((f) => f.stage === "qf").length, 4);
  const group = new Map(teams.map((t) => [t.id, t.group]));
  const half = (ns) => r.filter((f) => f.stage === "qf" && ns.includes(f.n)).flatMap((f) => [group.get(f.home), group.get(f.away)]);
  assert.deepEqual(half([1, 2]).sort(), [1, 2, 3, 4]);
  assert.deepEqual(half([3, 4]).sort(), [1, 2, 3, 4]);
  assert.equal(new Set(r.filter((f) => f.stage === "qf").flatMap((f) => [f.home, f.away])).size, 8);
  assert.ok(champion(teams, r));
});

test("a level knockout game has no winner until penalties are entered", () => {
  const f = { home: "a", away: "b", homeScore: 1, awayScore: 1, pens: null };
  assert.equal(winnerOf(f), null);
  assert.equal(winnerOf({ ...f, pens: "away" }), "b");
});

test("round robin champion only once every game is in", () => {
  const { teams, fixtures } = makeDraw(ids(5), "round_robin", 0, 1);
  const some = resolveBracket(teams, played(fixtures, (_, i) => (i ? [1, 0] : [null, null])));
  assert.equal(champion(teams, some), null);
  const all = resolveBracket(teams, played(fixtures, (f) => (f.home === "t3" ? [5, 0] : f.away === "t3" ? [0, 5] : [0, 0])));
  assert.equal(champion(teams, all), "t3");
});
