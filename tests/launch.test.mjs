// S7 launch kit: claim rules, launch emails, sending without repeats.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// "@/x" → src/x.ts, so the real modules load outside Next.
const src = new URL("../src/", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const resolve = (s, c, n) =>
  n(s.startsWith("@/") ? ${JSON.stringify(src)} + s.slice(2) + ".ts" : s, c);`)}`);

const { claimStatus, homeArea, isClaimToken, profileName, weeklyAvailability } = await import("../src/lib/claim.ts");
const { areaUnlockEmail, claimEmail, deliver } = await import("../src/server/launchEmails.ts");
const { communityUrl } = await import("../src/lib/community.ts");

const SITE = "https://5sfindr.com";
const UNSUB = "11111111-2222-3333-4444-555555555555";
const TOKEN = "ab".repeat(32);

test("claim link: works for 30 days, once", () => {
  const now = Date.parse("2027-02-01T00:00:00Z");
  const row = (days, claimed_at = null) => ({ claim_email_at: new Date(now - days * 864e5).toISOString(), claimed_at });
  assert.equal(claimStatus(row(29), now), "ok");
  assert.equal(claimStatus(row(31), now), "expired");
  assert.equal(claimStatus(row(1, "2027-01-31T00:00:00Z"), now), "claimed");
  assert.equal(claimStatus(null, now), "unknown");
  assert.equal(claimStatus({ claim_email_at: null, claimed_at: null }, now), "unknown");
  assert.ok(isClaimToken(TOKEN));
  for (const bad of [undefined, "", "abc", TOKEN.toUpperCase(), `${TOKEN}0`]) assert.ok(!isClaimToken(bad));
});

test("waitlist answers become profile fields", () => {
  assert.deepEqual(weeklyAvailability(["weekday_lunch", "weekday_evenings", "weekend_mornings", "nonsense"]), {
    mon: ["afternoon", "evening"], tue: ["afternoon", "evening"], wed: ["afternoon", "evening"],
    thu: ["afternoon", "evening"], fri: ["afternoon", "evening"], sat: ["morning"], sun: ["morning"],
  });
  assert.equal(weeklyAvailability([]), null);
  assert.equal(weeklyAvailability(null), null);
  assert.equal(homeArea("Pinelands"), "Pinelands");
  assert.equal(homeArea("Just visiting Cape Town"), null);
  assert.equal(profileName(` ${"x".repeat(80)}`).length, 50);
});

test("both emails: unsubscribe link, one-click headers, sender; names are escaped", () => {
  const base = { id: "1", email: "a@test.co", name: `<b>Sam</b> Smith`, unsub_token: UNSUB };
  const claim = claimEmail({ ...base, founding_number: 47, claim_token: TOKEN }, SITE);
  const area = areaUnlockEmail({ ...base, area: "southern", players: 51, weekly_games: 3 }, "Southern Suburbs", SITE);
  for (const e of [claim, area]) {
    assert.equal(e.to, "a@test.co");
    for (const body of [e.html, e.text]) {
      assert.ok(body.includes(`${SITE}/unsubscribe?t=${UNSUB}`));
      assert.ok(body.includes("Sent by 5sFindr"));
    }
    assert.equal(e.headers["List-Unsubscribe"], `<${SITE}/api/unsubscribe?t=${UNSUB}>`);
    assert.equal(e.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
    assert.ok(!e.html.includes("<b>Sam"));
  }
  assert.ok(claim.text.includes(`${SITE}/claim/${TOKEN}`) && claim.text.includes("#047"));
  assert.ok(!claimEmail({ ...base, founding_number: null, claim_token: TOKEN }, SITE).text.includes("Founding"));
  assert.ok(area.text.includes("51 players and 3 weekly games"));
});

test("deliver: puts back only what Resend surely refused", async () => {
  const emails = ["a", "b", "c", "d"].map((to) => ({ to, subject: "", html: "", text: "" }));
  const run = async (answer) => {
    const calls = [];
    const res = await deliver(emails, async (batch) => {
      calls.push(batch.map((e) => e.to).join(""));
      return answer(batch, calls.length);
    }, 0);
    return { ...res, calls };
  };
  const ok = (b) => ({ ok: true, sent: b.length });
  const no = (status) => ({ ok: false, status, error: `Resend ${status}` });

  let r = await run(ok);
  assert.deepEqual([r.sent, r.putBack, r.calls], [4, [], ["abcd"]]);
  r = await run(() => no(429)); // quota used up: try again another day
  assert.deepEqual([r.sent, r.putBack], [0, [0, 1, 2, 3]]);
  r = await run(() => ({ ok: false, skipped: true, error: "no key" }));
  assert.deepEqual(r.putBack, [0, 1, 2, 3]);
  for (const unclear of [no(500), { ok: false, error: "fetch failed" }]) {
    r = await run(() => unclear); // may have gone out: never risk a second email
    assert.deepEqual([r.sent, r.putBack, r.calls.length], [0, [], 1]);
  }
  r = await run((b) => (b.some((e) => e.to === "b") ? no(422) : ok(b))); // one bad address
  assert.deepEqual([r.sent, r.putBack, r.calls], [3, [], ["abcd", "a", "b", "c", "d"]]);
  r = await run((b, n) => (n === 1 ? no(422) : n <= 3 ? ok(b) : no(429))); // quota ends half-way
  assert.deepEqual([r.sent, r.putBack], [2, [2, 3]]);
  assert.deepEqual((await deliver([], async () => assert.fail("no call"))).sent, 0);
});

test("WhatsApp link: current group by default, replaceable, hideable", () => {
  const set = (v) => { if (v === undefined) delete process.env.WHATSAPP_COMMUNITY_URL; else process.env.WHATSAPP_COMMUNITY_URL = v; };
  set(undefined);
  assert.match(communityUrl(), /^https:\/\/chat\.whatsapp\.com\//);
  set("https://chat.whatsapp.com/NewInvite");
  assert.equal(communityUrl(), "https://chat.whatsapp.com/NewInvite");
  for (const v of ["off", "https://evil.example/chat.whatsapp.com/x", "javascript:alert(1)"]) { set(v); assert.equal(communityUrl(), null); }
  set(undefined);
});
