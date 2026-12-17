// Writes the holiday batch (2026-W51 → 2027-W01): 3 Regulars skits + 2 real aerial clips a week.
// Run from anywhere:  node content/series/the-regulars/make-weeks.mjs [--force]
// Writes content/<week>/posts/NN-slug/{props.json,post.md} and copies the cast stills and aerial clips into each
// week folder (the week folder is Remotion's public dir). Existing posts are kept unless --force.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const content = path.resolve(here, "../..");
const force = process.argv.includes("--force");

const CAST = { Rashaad: "am_onyx", Kyle: "am_puck", Sizwe: "am_eric", Jason: "am_michael" };
const STILL = { Rashaad: "cast/rashaad.jpg", Kyle: "cast/kyle.jpg", Sizwe: "cast/sizwe.jpg", Jason: "cast/jason.jpg" };
const CTA = "Run a game? 5sfindr.com/organise";
const END_VO = "Fives Finder. Free for organisers. Run your game at Fives Finder dot com slash organise.";
const TAGS_TT = "#capetown #5aside #capetownfootball #fivesfootball #5sfindr";
const TAGS_IG = "#capetown #capetownfootball #5aside #fivesfootball #capetownlife #football #5sfindr";
const strip = (s) => s.replace(/~([^~:]+)(:[a-z]+)?~/g, "$1");
const endCard = (n) => ({
  cta: CTA,
  vo: `vo/${n}-end.wav`,
  voText: END_VO,
  sfx: [{ src: "relay", vol: 0.6 }, { src: "crt-off", at: -0.45, vol: 0.8 }],
});

// ---------- The batch ----------
// Skit line: [speaker, line, opts]  speaker = cast name, or "phone"/"list" (a screen; the line is said by `by`).
const WEEKS = {
  "2026-W51": [
    { n: "01", slug: "the-1704-excuse", kind: "skit", day: "Thu 17 Dec", tt: "18:30", ig: "18:30",
      title: "The 17:04 Excuse...", say: "The five oh four excuse", ep: 1, pillar: "Organiser pain (the game-day drop-out)",
      lines: [
        ["Rashaad", "Kick-off half six. Ten confirmed."],
        ["Kyle", "Bru. My cousin's dog ate my boots."],
        ["Rashaad", "Mm. You don't have a cousin."],
        ["Kyle", "Second cousin."],
        ["phone", "Link's in the group. Spot's open.", { by: "Rashaad", screen: { screen: "invite", organiser: "Rashaad", venue: "Rondebosch Common", area: "Rondebosch", kickoff: "Thursday 18:30", court: false, claimAt: 0.6 }, label: "ONE LINK" }],
        ["phone", "Full.", { by: "Rashaad", screen: { screen: "fill", title: "Thursday 5s", kickoff: "Thu · 18:30 · Rondebosch Common", max: 10, startTaken: 9, names: ["Rashaad", "Sizwe", "Jason", "Aisha", "Thabo", "Ana", "Yusuf", "Kai", "Sam", "Pieter"], endLabel: "GAME ON" }, label: "THURSDAY 5s" }],
        ["Kyle", "Wait. Who's Pieter?"],
      ],
      q: "What's the worst excuse you've ever had at 17:04? 👇" },
    { n: "02", slug: "ten-yeses-top-down", kind: "aerial", day: "Sat 19 Dec", tt: "09:00", ig: "09:00",
      pillar: "Culture (real game, top down)",
      hook: { text: "TEN\n*YESES.*", voText: "This is what ten people saying ~yes:stutter~ looks like." },
      beats: [
        ["topdown-shadows", "Real game. Cape Town. Shot from above."],
        ["topdown-run", "Somebody had to send the message. Count the heads."],
        ["wide-game-a", "Chase the money. Find the sub at five p.m."],
        ["rise-reveal", "Next time, that part's one link."],
      ],
      q: "How many messages does it take to get your ten together? 👇" },
    { n: "03", slug: "five-minutes-away", kind: "skit", day: "Mon 21 Dec", tt: "18:30", ig: "18:30",
      title: "Sizwe Is 5 Minutes Away...", say: "Sizwe is five minutes away", ep: 2, pillar: "Culture (the late one)",
      lines: [
        ["Rashaad", "Where are you?"],
        ["Sizwe", "Five minutes away, my guy."],
        ["Rashaad", "Mm. You're in a towel."],
        ["Sizwe", "It's a fast towel."],
        ["Rashaad", "Kick-off was ten minutes ago."],
        ["phone", "Good thing the list shows who's actually coming.", { by: "Rashaad", screen: { screen: "fill", title: "Monday 5s", kickoff: "Mon · 18:30 · Green Point Urban Park", max: 10, startTaken: 8, names: ["Rashaad", "Kyle", "Jason", "Aisha", "Thabo", "Ana", "Yusuf", "Kai", "Sam", "Nandi"], endLabel: "GAME ON" }, label: "WHO'S IN" }],
        ["Sizwe", "Four minutes away."],
      ],
      q: "Tag the friend who's always five minutes away 👇" },
    { n: "04", slug: "golden-hour-fives", kind: "aerial", day: "Tue 22 Dec", tt: "18:30", ig: "18:30",
      pillar: "Culture (golden hour)",
      hook: { text: "GOLDEN\nHOUR\n*FIVES.*", voText: "Golden hour. Ten players. ~One:pitch~ ball." },
      beats: [
        ["wide-game-b", "December evenings were made for this."],
        ["topdown-ball", "No booking drama. No who's-coming drama."],
        ["lowpass", "Just the game."],
      ],
      q: "Who's still playing over the holidays? 👇" },
    { n: "05", slug: "pay-you-friday", kind: "skit", day: "Wed 23 Dec", tt: "18:30", ig: "18:30",
      title: "Jason Will Pay You Friday...", ep: 3, pillar: "Organiser pain (chasing money)",
      lines: [
        ["Jason", "I'll pay you Friday."],
        ["Rashaad", "Mm. Which Friday?"],
        ["Jason", "A Friday."],
        ["Rashaad", "It's been four Fridays."],
        ["list", "So now there's a list.", { by: "Rashaad", title: "WHO'S PAID · R60", items: ["Rashaad ✓", "Kyle ✓", "Sizwe ✓", "Jason ✗"] }],
        ["Jason", "This Friday. This one."],
      ],
      q: "How much are you still owed for fives? 👇" },
  ],
  "2026-W52": [
    { n: "01", slug: "christmas-eve-game", kind: "skit", day: "Thu 24 Dec", tt: "10:00", ig: "10:00",
      title: "The Christmas Eve Game...", ep: 4, pillar: "Culture (holiday game)",
      lines: [
        ["Rashaad", "Christmas Eve game. Who's in?"],
        ["Kyle", "My mom says I'm grounded."],
        ["Rashaad", "Mm. You're twenty six."],
        ["Kyle", "She's very strict."],
        ["Sizwe", "I'm in. Five minutes away."],
        ["phone", "Link's in the group. First ten are in.", { by: "Rashaad", screen: { screen: "invite", organiser: "Rashaad", venue: "Green Point Urban Park", area: "Green Point", kickoff: "Thursday 17:00", court: false, claimAt: 0.6 }, label: "ONE LINK" }],
        ["Jason", "I'll pay you after Christmas."],
      ],
      q: "Is there a Christmas Eve game where you are? 👇" },
    { n: "02", slug: "boxing-day-walk-it-off", kind: "aerial", day: "Sat 26 Dec", tt: "09:00", ig: "09:00",
      pillar: "Culture (Boxing Day)",
      hook: { text: "BOXING\nDAY.\n*WALK IT OFF.*", voText: "Boxing Day. ~Walk:stutter~ it off." },
      beats: [
        ["topdown-run", "Yesterday was gammon and trifle."],
        ["wide-game-a", "Today is ten people and one ball."],
        ["topdown-press", "Find a game. Or start one."],
      ],
      q: "Boxing Day fives: yes or no? 👇" },
    { n: "03", slug: "who-brought-the-ball", kind: "skit", day: "Mon 28 Dec", tt: "18:30", ig: "18:30",
      title: "Who Brought The Ball...", ep: 5, pillar: "Organiser pain (the admin)",
      lines: [
        ["Rashaad", "Okay. Who brought the ball?"],
        ["Kyle", "I thought Sizwe."],
        ["Sizwe", "I thought Jason."],
        ["Jason", "I thought this was a fitness session."],
        ["Rashaad", "Mm."],
        ["phone", "Time. Place. Who's in. One link.", { by: "Rashaad", screen: { screen: "invite", organiser: "Rashaad", venue: "Rondebosch Common", area: "Rondebosch", kickoff: "Monday 18:30", court: false, claimAt: 0.6 }, label: "ONE LINK" }],
        ["Kyle", "Does the link bring the ball?"],
      ],
      q: "Who's the ball guy in your group? 👇" },
    { n: "04", slug: "the-drone-saw-everything", kind: "aerial", day: "Tue 29 Dec", tt: "18:30", ig: "18:30",
      pillar: "Culture (fives humour)",
      hook: { text: "THE DRONE\nSAW\n*EVERYTHING.*", voText: "The drone saw ~everything:wow~." },
      beats: [
        ["topdown-press", "Five people chasing one ball."],
        ["topdown-ball", "One guy who hasn't left the goal line."],
        ["wide-game-b", "Every fives game has him."],
      ],
      q: "Which one are you in your fives group? 👇" },
    { n: "05", slug: "new-years-resolutions", kind: "skit", day: "Wed 30 Dec", tt: "18:30", ig: "18:30",
      title: "New Year's Resolutions...", ep: 6, pillar: "Culture (resolutions)",
      lines: [
        ["Kyle", "This year I'll never drop out."],
        ["Rashaad", "Mm. It's the thirtieth."],
        ["Kyle", "Next year, then."],
        ["Jason", "I'll pay everyone back."],
        ["Sizwe", "I'll be early."],
        ["Rashaad", "I'll just send the link."],
      ],
      q: "What's your fives resolution for next year? 👇" },
  ],
  "2026-W53": [
    { n: "01", slug: "last-game-of-the-year", kind: "skit", day: "Thu 31 Dec", tt: "10:00", ig: "10:00",
      title: "The Last Game Of The Year...", ep: 7, pillar: "Culture (season finale)",
      lines: [
        ["Rashaad", "Last game of the year. Ten in."],
        ["Kyle", "I'm actually here."],
        ["Sizwe", "I'm early."],
        ["Jason", "Here's your sixty."],
        ["list", "Everyone paid.", { by: "Rashaad", title: "WHO'S PAID · R60", items: ["Rashaad ✓", "Kyle ✓", "Sizwe ✓", "Jason ✓"] }],
        ["Rashaad", "Mm. Something's wrong.", { zoom: "out" }],
      ],
      q: "Best game you played this year? 👇" },
    { n: "02", slug: "new-year-same-field", kind: "aerial", day: "Sat 2 Jan", tt: "09:00", ig: "09:00",
      pillar: "Culture (new year)",
      hook: { text: "NEW YEAR.\nSAME\n*FIELD.*", voText: "New year. Same ~field:stutter~." },
      beats: [
        ["rise-reveal", "Same ten. Same arguments about offside."],
        ["topdown-shadows", "Different year. Less admin."],
        ["wide-game-a", "If you run the game, start the year with one link."],
      ],
      q: "Who's back on the field this week? 👇" },
    { n: "03", slug: "january-kyle", kind: "skit", day: "Mon 4 Jan", tt: "18:30", ig: "18:30",
      title: "New Year, New Kyle...", ep: 8, pillar: "Organiser pain (commitment)",
      lines: [
        ["Kyle", "New year, new me. I'm in every week."],
        ["Rashaad", "Mm. The game repeats every Thursday."],
        ["Kyle", "Every week?"],
        ["Rashaad", "Same time. Same link."],
        ["Kyle", "Can I start in February?"],
      ],
      q: "How long do January fitness plans last in your group? 👇" },
    { n: "04", slug: "how-many-messages", kind: "aerial", day: "Tue 5 Jan", tt: "18:30", ig: "18:30",
      pillar: "Organiser pain (real game)",
      hook: { text: "HOW MANY\n*MESSAGES?*", voText: "How many ~messages:stutter~ did this take?" },
      beats: [
        ["wide-game-b", "Ten players on a field looks easy."],
        ["topdown-run", "Getting them there never is."],
        ["lowpass", "One link. They tap I'm in. You see who's coming."],
      ],
      q: "Organisers: how many messages to fill a game? 👇" },
    { n: "05", slug: "the-new-guy", kind: "skit", day: "Wed 6 Jan", tt: "18:30", ig: "18:30",
      title: "The New Guy...", ep: 9, pillar: "Newcomer (new to Cape Town)",
      lines: [
        ["Sizwe", "Who's the new guy?"],
        ["Rashaad", "Pieter. Moved here last week. Tapped the link."],
        ["Sizwe", "He's better than Kyle."],
        ["Kyle", "I can hear you."],
        ["Rashaad", "Mm. Pieter stays."],
      ],
      q: "New in Cape Town? Where did you find your first game? 👇" },
  ],
  "2027-W01": [
    { n: "01", slug: "one-thumbs-up", kind: "skit", day: "Thu 7 Jan", tt: "18:30", ig: "18:30",
      title: "Thirty Eight Members...", ep: 10, pillar: "Organiser pain (the group chat)",
      lines: [
        ["Rashaad", "Thirty eight people in the group. One thumbs up."],
        ["Kyle", "The thumbs up was me."],
        ["Rashaad", "Mm. So you're in?"],
        ["Kyle", "No. I was just liking it."],
        ["phone", "Link. Tap I'm in. That's it.", { by: "Rashaad", screen: { screen: "invite", organiser: "Rashaad", venue: "Green Point Urban Park", area: "Green Point", kickoff: "Thursday 18:30", court: false, claimAt: 0.6 }, label: "ONE LINK" }],
      ],
      q: "What does a thumbs up mean in your fives group? 👇" },
    { n: "02", slug: "this-is-the-point", kind: "aerial", day: "Sat 9 Jan", tt: "09:00", ig: "09:00",
      pillar: "Culture (why we play)",
      hook: { text: "THIS IS\nTHE\n*POINT.*", voText: "This is the ~point:pitch~." },
      beats: [
        ["topdown-shadows", "Not the app. Not the group chat."],
        ["wide-game-a", "Ten people, one ball, a Saturday morning."],
        ["rise-reveal", "We just make getting there easier."],
      ],
      q: "What time is your Saturday game? 👇" },
    { n: "03", slug: "the-ringer", kind: "skit", day: "Mon 11 Jan", tt: "18:30", ig: "18:30",
      title: "Kyle Brought A Ringer...", ep: 11, pillar: "Culture (the ringer)",
      lines: [
        ["Kyle", "Relax. I'm bringing a ringer."],
        ["Rashaad", "Mm. Who?"],
        ["Kyle", "My uncle."],
        ["Rashaad", "Your uncle is fifty eight."],
        ["Kyle", "He played semi-pro."],
        ["Rashaad", "In nineteen ninety four."],
      ],
      q: "Who's the oldest player in your fives game? 👇" },
    { n: "04", slug: "tuesday-ten", kind: "aerial", day: "Tue 12 Jan", tt: "18:30", ig: "18:30",
      pillar: "Organiser pain (weekly game)",
      hook: { text: "EVERY\n*WEEK.*", voText: "Same game. Every ~week:stutter~." },
      beats: [
        ["topdown-press", "Weekly games die from admin, not football."],
        ["wide-game-b", "Post it once. It repeats."],
        ["topdown-ball", "Players tap I'm in. You tick who paid."],
      ],
      q: "How long has your weekly game been running? 👇" },
    { n: "05", slug: "organiser-burnout", kind: "skit", day: "Wed 13 Jan", tt: "18:30", ig: "18:30",
      title: "The Organiser...", ep: 12, pillar: "Organiser pain (burnout)",
      lines: [
        ["Rashaad", "I count heads. I chase money. I find subs."],
        ["Sizwe", "When do you actually play?"],
        ["Rashaad", "Mm. Good question."],
        ["phone", "Now the link does the counting.", { by: "Rashaad", screen: { screen: "fill", title: "Wednesday 5s", kickoff: "Wed · 18:30 · Rondebosch Common", max: 10, startTaken: 5, names: ["Rashaad", "Sizwe", "Kyle", "Jason", "Pieter", "Aisha", "Thabo", "Ana", "Kai", "Sam"], endLabel: "GAME ON" }, label: "WHO'S IN" }],
        ["Rashaad", "And I play."],
      ],
      q: "Organisers: what's the worst part of running the game? 👇" },
  ],
};

// ---------- Builders ----------
const coord = (p) => `33.96° S, 18.47° E · ${p.day.slice(0, 3).toUpperCase()} ${p.tt}`;
const postId = (week, p) => `${week.slice(2, 4)}${week.slice(5).toLowerCase()}-${p.n}-${p.slug}`;

function skitProps(week, p) {
  const beats = p.lines.map(([who, line, o = {}], i) => {
    const speaker = who === "phone" || who === "list" ? o.by : who;
    let visual;
    if (who === "phone") visual = { kind: "phone", label: o.label, ...o.screen };
    else if (who === "list") visual = { kind: "list", title: o.title, items: o.items };
    else visual = { kind: "still", src: STILL[who], speaker: who, zoom: o.zoom ?? (i % 2 ? "out" : "in") };
    const sfx = who === "phone" ? [{ src: "im-alert", at: 0.3 }] : who === "list" ? [{ src: "data-chirp", at: 0.2 }] : i === 0 ? [{ src: "static-hit", vol: 0.4 }] : [];
    return { visual, caption: line, vo: `vo/${p.n}-b${i + 1}.wav`, voText: line, speaker, minSec: Math.max(1.4, line.split(" ").length / 3), sfx };
  });
  return {
    type: "short",
    id: postId(week, p),
    coord: coord(p),
    subs: "yellow",
    cast: CAST,
    hook: {
      text: `THE REGULARS\n*${p.title.toUpperCase()}*`,
      vo: `vo/${p.n}-hook.wav`,
      voText: `The Regulars. ${p.say ?? p.title.replace(/\.\.\.$/, "")}.`,
      minSec: 1.8,
      sfx: [{ src: "crt-on", vol: 0.8 }, { src: "glitch-burst", at: 1.2, vol: 0.5 }],
    },
    beats,
    end: endCard(p.n),
  };
}

function aerialProps(week, p) {
  return {
    type: "short",
    id: postId(week, p),
    coord: coord(p),
    hook: { text: p.hook.text, vo: `vo/${p.n}-hook.wav`, voText: p.hook.voText, minSec: 1.8, sfx: [{ src: "crt-on", vol: 0.8 }, { src: "static-hit", at: 1.4, vol: 0.4 }] },
    beats: p.beats.map(([clip, line], i) => ({
      visual: i === 0 ? { kind: "clip", src: `footage/${clip}.mp4`, label: "REAL GAME · CAPE TOWN" } : { kind: "clip", src: `footage/${clip}.mp4` },
      caption: strip(line),
      vo: `vo/${p.n}-b${i + 1}.wav`,
      voText: line,
      minSec: Math.max(2, line.split(" ").length / 3),
      sfx: i === 0 ? [{ src: "servo", vol: 0.4 }] : [{ src: "glitch-burst", vol: 0.3 }],
    })),
    end: endCard(p.n),
  };
}

function postMd(week, p, props) {
  const skit = p.kind === "skit";
  const head = skit ? p.title : strip(p.hook.voText);
  const all = JSON.stringify(props);
  const vo = [["hook", props.hook], ...props.beats.map((b, i) => [`b${i + 1}`, b]), ["end", props.end]]
    .map(([k, s]) => `| \`vo/${p.n}-${k}.wav\` | ${s.speaker ? `${s.speaker} (cast voice)` : "Narrator"} | ${s.voText} |`)
    .join("\n");
  const what = "5sFindr (said Fives Finder) is a free tool for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed.";
  const disclose = skit ? "The Regulars are made-up AI characters, not real people." : "Real game, filmed from above by the 5sFindr team.";
  const alt = skit
    ? `Vertical video in an early-2000s video game style. Title card: The Regulars, ${p.title} ${p.lines
        .map(([w, l, o = {}]) => `${w === "phone" || w === "list" ? `A phone screen (${o.by})` : w}: “${l}”`)
        .join(" ")} Ends: 5sFindr logo, run a game at 5sfindr.com/organise.`
    : `Vertical video: drone footage of a real 5-a-side game on a grass field in Cape Town at golden hour, players seen from above. Text: ${strip(p.hook.voText)} ${p.beats.map((b) => strip(b[1])).join(" ")} Ends: 5sFindr logo, run a game at 5sfindr.com/organise.`;
  const claims = ["one link, players tap “I'm in” with no app"];
  if (/PAID|who paid/.test(all)) claims.push("who's paid list");
  if (/repeats/.test(all)) claims.push("weekly repeat");
  return `# ${p.n} · ${head}

- **Day:** ${p.day}
- **Pillar:** ${p.pillar}
- **Format:** Short${skit ? ` (The Regulars, episode ${p.ep})` : " (real aerial footage)"}
- **Where and when (SAST):** TikTok ${p.tt} · IG Reel ${p.ig} · FB Reel
- **Footage:** ${skit ? "AI-generated original characters (Canva stills, PS2 style) + mocked app screens" : "Zoran's own drone footage of a pick-up game (footage/*.mp4, cut from content/Aerial footage 1/2)"}
- **Status:** draft, waiting for Zoran's review

**Hook formula:** ${skit ? "Episode title ending in “...” (series hook) + straight man “Mm.”" : "Cold statement over real footage"}.

## Voice lines (AI voices, see \`content/VOICE.md\`)

| File | Who | Line |
|---|---|---|
${vo}

Render: \`${props.id}.mp4\`

## Caption: TikTok

${skit ? `The Regulars: ${p.title}` : strip(p.hook.voText)}

${p.q}

${what} Run a game? Post it free: 5sfindr.com/organise

${disclose}

Hashtags: ${TAGS_TT}${skit ? " #theregulars" : ""}

## Caption: Instagram + Facebook

${skit ? `The Regulars: ${p.title}` : strip(p.hook.voText)}

${p.q}

${what} Run a game? Post it free: 5sfindr.com/organise (link in bio)

${disclose}

Hashtags (IG, end of caption): ${TAGS_IG}${skit ? " #theregulars" : ""}

## Alt text

${alt}

## Notes and honesty check

- ${skit ? "Characters are original and AI-made (no real people, no existing IP). Disclosed in the caption + AI voice chip." : "Real footage of Zoran's own game. Players are tiny from above; confirm the group is OK with it being posted."}
- Product claims used: ${claims.join(", ")}. **True only once guest join works in prod** (Supabase anonymous sign-ins on).
- No music. Sound design only.
`;
}

// ---------- Write ----------
const copy = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (!fs.existsSync(to) || fs.statSync(to).size !== fs.statSync(from).size) fs.copyFileSync(from, to);
};
for (const [week, posts] of Object.entries(WEEKS)) {
  const weekDir = path.join(content, week);
  for (const f of fs.readdirSync(path.join(here, "cast")).filter((f) => f.endsWith(".jpg"))) copy(path.join(here, "cast", f), path.join(weekDir, "cast", f));
  for (const f of fs.readdirSync(path.join(content, "footage/aerial"))) copy(path.join(content, "footage/aerial", f), path.join(weekDir, "footage", f));
  for (const p of posts) {
    const dir = path.join(weekDir, "posts", `${p.n}-${p.slug}`);
    if (fs.existsSync(path.join(dir, "props.json")) && !force) {
      console.log(`· ${week}/${p.n}-${p.slug} exists, kept`);
      continue;
    }
    const props = p.kind === "skit" ? skitProps(week, p) : aerialProps(week, p);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "props.json"), JSON.stringify(props, null, 2) + "\n");
    fs.writeFileSync(path.join(dir, "post.md"), postMd(week, p, props));
    console.log(`✓ ${week}/${p.n}-${p.slug}`);
  }
}
