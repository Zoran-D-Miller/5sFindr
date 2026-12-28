# Low-poly ep06 · Born on a Basketball Court

- **Day:** Sat 9 Jan 2027, 18:30 SAST · IG trial reel (W01 item 07). Queued in `2027-W01/queue.json`, waiting for Zoran's approval.
- **Pillar:** 5s football facts → organiser CTA
- **Format:** Low-poly fact short (hook fact → "You see," simple cause → escalate → joke ending), built in-house with polykit (three.js in Remotion), wrapped in the 5sFindr look like ep02–04
- **Where and when (SAST):** IG Reel as a trial reel (non-followers first), 18:30
- **Footage:** all shots drawn in code (`content/studio/src/polykit/`), body spec in `body.json` (timed from `spec.json` + `vo/words.json`). No stock, no AI image tool, no real people.

**Hook formula:** Origin fact ("Born on a basketball court."), kicker: Montevideo · 34.90° S, 56.16° W · 1930.

## Renders

| File | Size | Use |
|---|---|---|
| `reel-9x16.mp4` | 1080×1920 | IG Reel (trial), also fine for TikTok / FB Reels |
| `stills/reel-9x16-cover.png` | 1080×1920 | Cover (the hook) |

## Voice lines (AI voice: luvvoice, English (South Africa) · Luke (Male))

| File | Who | Line |
|---|---|---|
| `vo/narration.wav` | Narrator | Five-a-side was born on a basketball court. Montevideo, nineteen thirty. A YMCA teacher had players, a basketball court, and no full-size pitch. So he wrote his own game. Five players a side, from basketball. Forty minutes, from basketball. Goalkeeper rules from water polo. The goals from handball. You see, he didn't wait for a proper field. He used the space he had. The YMCA spread his game across South America, and it became futsal. All because one teacher stopped waiting. Meanwhile, your group chat is still waiting for someone to book the pitch. |
| `vo/endline.wav` | Narrator | Start the game yourself. Post it free at Fives Finder dot com. |

## Caption: Instagram

Five-a-side was born on a basketball court.

Montevideo, 1930: a YMCA teacher had players, a basketball court and no full-size pitch, so he wrote his own game. Five a side and 40 minutes from basketball, keeper rules from water polo, goals from handball. It spread across South America and became futsal.

Who in your group chat is still "waiting to book the pitch"? 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise (link in bio)

Hashtags (IG, end of caption): #capetown #capetownfootball #5aside #futsal #fivesfootball #footballhistory #footballfacts #5sfindr

## Ad copy (Meta, for when there's budget)

- **Headline:** Post your game free
- **Description:** 5sfindr.com/organise
- **Button:** Learn more → `https://5sfindr.com/organise?utm_source=meta&utm_medium=paid&utm_campaign=lowpoly-ep06`
- **AI:** no visible label. Meta's "AI info" toggle stays on for the AI voice.

## Alt text

Vertical video in a low-poly 3D game style. Opening card: "Born on a basketball court." A ball and a whistle float in a dark void while a voice tells how a YMCA teacher in Montevideo in 1930 had a basketball court and no full-size pitch, so he wrote his own game. A rule board, shirts, a stopwatch and a ball float by as the rules are listed. Players kick and cheer on a small pitch. Ends with a phone and a player slumped on a couch, "your group chat is still waiting for someone to book the pitch", then "Start the game yourself. Post your game free, 5sfindr.com/organise."

## Fact check

- US Youth Futsal, history page: futsal started in 1930 when a teacher in Montevideo created indoor football for YMCAs, for basketball courts; rule book 1933; team size (five) and 40 minutes from basketball, goalkeeper rules from water polo, field and goal sizes from handball; the YMCA spread it across South America: https://www.usyouthfutsal.com/futsal-history
- Same account (citing US Futsal): https://www.jouksoccer.com/futsal-history
- The voice names no person ("a YMCA teacher"). "Handball" is said as "the goals from handball" (the source: field and goal sizes).

## Notes and honesty check

- CTA is the organiser one ("Post your game free"). On 27 Dec 2026 the `matches` table had **0 upcoming games** (`kickoff_at > now()`), so "Find a game" would promise something that isn't there yet.
- Product claims: one link, players tap “I'm in”, no app needed.
- AI: no on-screen chip or caption line. Platform flags only: IG "AI info" (publisher).
- No music. Sound: narration + Swiss set only (`swiss-lock`, `swiss-tick`, `swiss-pulse`, `swiss-glass`, `swiss-out`).
- No competitor named. No real person's likeness: all figures are generic polykit characters. No fake numbers: every stat is sourced below, nothing about our own users.
