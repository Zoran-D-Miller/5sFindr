# Low-poly ep03 · Your Shins Are Bored

- **Day:** not scheduled. Draft, waiting for Zoran ("approve lowpoly-ep03").
- **Pillar:** 5s health facts → organiser CTA
- **Format:** Low-poly fact short (hook fact → "You see," simple cause → escalate → joke ending), built in-house with polykit (three.js in Remotion), wrapped in the 5sFindr look like the trial
- **Where and when (SAST):** TikTok · IG Reel · FB Reel (organic), 18:30 slot like the trial
- **Footage:** all shots drawn in code (`content/studio/src/polykit/`), body spec in `body.json`. No stock, no AI image tool, no real people.
- **Status:** draft, not queued

**Hook formula:** Pattern break ("Jogging is the slow way."), coordinates kicker (Copenhagen · 55.68° N, 12.57° E · 2010).

## Renders

| File | Size | Length | Use |
|---|---|---|---|
| `reel-9x16.mp4` | 1080×1920 | 31.1 s | TikTok, IG Reels, FB Reels (organic) |
| `stills/reel-9x16-cover.png` | 1080×1920 | frame 0 | Cover (the hook) |

No 15 s ad cuts yet (the trial had them); make them if this one goes to ads.

## Voice lines (AI voice: luvvoice, English (South Africa) · Luke (Male))

| File | Who | Line |
|---|---|---|
| `vo/narration.wav` | Narrator | If you want stronger bones, jogging might be the slow way. In Copenhagen, untrained women spent fourteen weeks either playing football or running, about two hours a week. The footballers' shin bones got around two percent denser. The runners gained less. You see, running is the same smooth step, over and over. Football is sprints, stops, turns and kicks, and bone builds up where the load is sudden and different. The footballers also jumped harder and got stronger hamstrings. The runners didn't. So keep jogging if you want. But your shins are bored. |
| `vo/endline.wav` | Narrator | Start the game yourself. Post it free at Fives Finder dot com. |

## Caption: TikTok

Jogging is the slow way.

In a Copenhagen study, untrained women played football or ran for 14 weeks, about 2 hours a week. The footballers' shin bones got about 2% denser; the runners gained less. Sprints, stops, turns and kicks load bone in ways a steady jog doesn't.

Tag the friend who only ever jogs 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise

Hashtags: #capetown #5aside #capetownfootball #fitnessfacts #5sfindr

## Caption: Instagram + Facebook

Jogging is the slow way.

In a Copenhagen study, untrained women played football or ran for 14 weeks, about 2 hours a week. The footballers' shin bones got about 2% denser; the runners gained less. Sprints, stops, turns and kicks load bone in ways a steady jog doesn't.

Tag the friend who only ever jogs 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise (link in bio)

Hashtags (IG, end of caption): #capetown #capetownfootball #5aside #fivesfootball #fitnessfacts #bonehealth #footballfacts #5sfindr

## Ad copy (Meta, for when there's budget)

- **Primary text:** Your shins are bored. Football loads bone in ways jogging doesn't. 5sFindr is free for anyone who runs 5-a-side in Cape Town: one link, players tap “I'm in”, no app needed.
- **Headline:** Post your game free
- **Description:** 5sfindr.com/organise
- **Button:** Learn more → `https://5sfindr.com/organise?utm_source=meta&utm_medium=paid&utm_campaign=lowpoly-ep03`
- **AI:** no visible label. Meta's "AI info" toggle stays on for the AI voice.
- No health promise in the ad text beyond the study result. Not medical advice.

## Alt text

Vertical video in a low-poly 3D game style. Opening card: "Jogging is the slow way." A jogger plods round a park loop while a voice explains a Copenhagen study: untrained women played football or ran for fourteen weeks. A clipboard, a calendar of weeks and a stopwatch float by. A bone glows with green rings for the footballers while the runners keep circling the track. Players sprint, stop, turn and kick on a pitch. Ends on a sleepy bored bone and "Start the game yourself. Post your game free, 5sfindr.com/organise."

## Fact check

- Helge et al. 2010, Scand J Med Sci Sports: 14 weeks, untrained premenopausal Danish women, about 1.8–1.9 h a week. Tibial bone density rose about 2.1–2.6% with football vs 0.7–1.1% with running; jump power and hamstring strength (+9–11%) improved in the football group only: https://pubmed.ncbi.nlm.nih.gov/20210909/
- Script wording kept to the study: "around two percent denser", "the runners gained less", "untrained women".

## Notes and honesty check

- CTA is the organiser one ("Post your game free"). On 25 Dec 2026 the `matches` table had **0 upcoming games** (`kickoff_at > now()`), so "Find a game" would promise something that isn't there yet. Switch to the player CTA once there are real games.
- Product claims: one link, players tap “I'm in”, no app needed. True since 21 Dec 2026 (full app open).
- AI: no on-screen chip or caption line. Platform flags only: IG "AI info" (publisher) and TikTok "AI-generated content" toggle.
- No music. Sound: narration + Swiss set only (`swiss-lock`, `swiss-tick`, `swiss-glass`, `swiss-out`).
- No competitor named. No real person's likeness: all figures are generic polykit characters. No fake numbers: every stat is sourced below, nothing about our own users.
