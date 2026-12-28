# Low-poly ep05 · Small Pitch, More Football

- **Day:** Fri 8 Jan 2027, 18:30 SAST · IG trial reel (W01 item 06). Queued in `2027-W01/queue.json`, waiting for Zoran's approval.
- **Pillar:** 5s football facts → organiser CTA
- **Format:** Low-poly fact short (hook fact → "You see," simple cause → escalate → joke ending), built in-house with polykit (three.js in Remotion), wrapped in the 5sFindr look like ep02–04
- **Where and when (SAST):** IG Reel as a trial reel (non-followers first), 18:30
- **Footage:** all shots drawn in code (`content/studio/src/polykit/`), body spec in `body.json` (timed from `spec.json` + `vo/words.json`). No stock, no AI image tool, no real people.

**Hook formula:** Pattern break ("Small pitch. More football."), kicker: England · academy pilot · under-9s.

## Renders

| File | Size | Use |
|---|---|---|
| `reel-9x16.mp4` | 1080×1920 | IG Reel (trial), also fine for TikTok / FB Reels |
| `stills/reel-9x16-cover.png` | 1080×1920 | Cover (the hook) |

## Voice lines (AI voice: luvvoice, English (South Africa) · Luke (Male))

| File | Who | Line |
|---|---|---|
| `vo/narration.wav` | Narrator | Five-a-side isn't small football. It's more football. In an English academy pilot, under-nine players played four-a-side, then eight-a-side. In the small games they made more than twice as many passes, more than three times the shots on goal, and six times the goals. You see, fewer players means more ball for everyone. Nobody hides on the wing. Everybody touches it, everybody tries something. The big game has a lot of standing around. The small game has none. So if you never get the ball, it's not you. It's the other twenty-one players. |
| `vo/endline.wav` | Narrator | Start the game yourself. Post it free at Fives Finder dot com. |

## Caption: Instagram

Small pitch. More football.

In an English academy pilot, under-9s played 4-a-side and 8-a-side. In the small games they made over twice the passes, over three times the shots and six times the goals. Fewer players, more ball for everyone.

Tag the mate who never gets passed to 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise (link in bio)

Hashtags (IG, end of caption): #capetown #capetownfootball #5aside #fivesfootball #footballfacts #smallsidedgames #5sfindr

## Ad copy (Meta, for when there's budget)

- **Headline:** Post your game free
- **Description:** 5sfindr.com/organise
- **Button:** Learn more → `https://5sfindr.com/organise?utm_source=meta&utm_medium=paid&utm_campaign=lowpoly-ep05`
- **AI:** no visible label. Meta's "AI info" toggle stays on for the AI voice.

## Alt text

Vertical video in a low-poly 3D game style. Opening card: "Small pitch. More football." A player stands on a 5-a-side pitch at dusk while a voice explains a youth academy pilot: four-a-side against eight-a-side. A clipboard, a league table and a gold trophy float by as the numbers land: twice the passes, three times the shots, six times the goals. Players run, kick and jump; a bar chart shows the standing around in the big game. Ends on a crowd of tiny figures and "Start the game yourself. Post your game free, 5sfindr.com/organise."

## Fact check

- Manchester United 4 v 4 pilot scheme for under-9s (Rick Fenoglio, Manchester Metropolitan University, early 2000s; reported in the FA coaching journal *Insight*). 4v4 vs 8v8 on average: 135% more passes, 260% more scoring attempts, 500% more goals, 225% more 1v1s, 280% more tricks: https://cdn2.sportngin.com/attachments/document/0098/7529/ManchesterUnitedPilotStudyonSmall-Sidedgames-2.pdf
- Summary of the same study: https://www.researchgate.net/publication/284885898_The_Manchester_United_4_v_4_pilot_scheme_for_U-9's_part_two_The_analysis
- Script wording: +135% = "more than twice", +260% = "more than three times", +500% = "six times". It says "English academy pilot" and "under-nine players" (no club name in voice or ad text).
- The "other twenty-one players" joke is about 11-a-side (22 players), not the study's 8v8.

## Notes and honesty check

- CTA is the organiser one ("Post your game free"). On 27 Dec 2026 the `matches` table had **0 upcoming games** (`kickoff_at > now()`), so "Find a game" would promise something that isn't there yet.
- Product claims: one link, players tap “I'm in”, no app needed.
- AI: no on-screen chip or caption line. Platform flags only: IG "AI info" (publisher).
- No music. Sound: narration + Swiss set only (`swiss-lock`, `swiss-tick`, `swiss-pulse`, `swiss-glass`, `swiss-out`).
- No competitor named. No real person's likeness: all figures are generic polykit characters. No fake numbers: every stat is sourced below, nothing about our own users.
