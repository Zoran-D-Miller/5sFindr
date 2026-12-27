# Low-poly ep07 · Your Friends Are a Health Habit

- **Day:** Sun 10 Jan 2027, 18:30 SAST · IG trial reel (W01 item 08). Queued in `2027-W01/queue.json`, waiting for Zoran's approval.
- **Pillar:** 5s football facts → organiser CTA
- **Format:** Low-poly fact short (hook fact → "You see," simple cause → escalate → joke ending), built in-house with polykit (three.js in Remotion), wrapped in the 5sFindr look like ep02–04
- **Where and when (SAST):** IG Reel as a trial reel (non-followers first), 18:30
- **Footage:** all shots drawn in code (`content/studio/src/polykit/`), body spec in `body.json` (timed from `spec.json` + `vo/words.json`). No stock, no AI image tool, no real people.

**Hook formula:** Reframe ("Your friends are a health habit."), kicker: 148 studies · 308,849 people · 2010.

## Renders

| File | Size | Use |
|---|---|---|
| `reel-9x16.mp4` | 1080×1920 | IG Reel (trial), also fine for TikTok / FB Reels |
| `stills/reel-9x16-cover.png` | 1080×1920 | Cover (the hook) |

## Voice lines (AI voice: luvvoice, English (South Africa) · Luke (Male))

| File | Who | Line |
|---|---|---|
| `vo/narration.wav` | Narrator | Your friends are a health habit. Researchers pooled one hundred and forty-eight studies, more than three hundred thousand people. People with stronger social ties had fifty percent better odds of survival over the study periods. And it held across age, sex and starting health. You see, people with a crew get checked on, get dragged out of the house, get noticed when they go quiet. The strongest link was for being properly part of a group. A weekly game is exactly that. Same faces, same time, and someone notices if you don't show up. So technically, five-a-side is healthcare. Just with more shouting. |
| `vo/endline.wav` | Narrator | Start the game yourself. Post it free at Fives Finder dot com. |

## Caption: Instagram

Your friends are a health habit.

A review of 148 studies (over 300,000 people) found people with stronger social ties had 50% better odds of survival over the study periods. The strongest link: being properly part of a group. Same faces, same time, someone notices if you don't show up.

Tag the crew that would notice if you went quiet 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise (link in bio)

Hashtags (IG, end of caption): #capetown #capetownfootball #5aside #fivesfootball #healthfacts #friendship #footballfacts #5sfindr

## Ad copy (Meta, for when there's budget)

- **Headline:** Post your game free
- **Description:** 5sfindr.com/organise
- **Button:** Learn more → `https://5sfindr.com/organise?utm_source=meta&utm_medium=paid&utm_campaign=lowpoly-ep07`
- **AI:** no visible label. Meta's "AI info" toggle stays on for the AI voice.

## Alt text

Vertical video in a low-poly 3D game style. Opening card: "Your friends are a health habit." Players cheer on a pitch while a voice explains a review of 148 studies and over 300,000 people. A clipboard floats by, a crowd of tiny figures stretches to the horizon and two bars grow on a chart. A phone glows, a player sits on a couch, hands on head, a league table and a calendar of weeks appear. Ends with players shouting on the pitch and "Start the game yourself. Post your game free, 5sfindr.com/organise."

## Fact check

- Holt-Lunstad, Smith & Layton 2010, *PLoS Medicine*, "Social Relationships and Mortality Risk: A Meta-analytic Review": 148 studies, 308,849 participants; OR 1.50 (95% CI 1.42–1.59), "a 50% increased likelihood of survival" with stronger social relationships; consistent across age, sex, initial health status, cause of death and follow-up; strongest for complex measures of social integration (OR 1.91): https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1000316
- Script wording: "fifty percent better odds of survival over the study periods" (odds, not "live 50% longer"), "link", never "cure". "People with a crew get checked on…" is the narrator's plain explanation, not a study finding.
- Health claim: observational. Ad text keeps to "link"; not medical advice.

## Notes and honesty check

- CTA is the organiser one ("Post your game free"). On 27 Dec 2026 the `matches` table had **0 upcoming games** (`kickoff_at > now()`), so "Find a game" would promise something that isn't there yet.
- Product claims: one link, players tap “I'm in”, no app needed.
- AI: no on-screen chip or caption line. Platform flags only: IG "AI info" (publisher).
- No music. Sound: narration + Swiss set only (`swiss-lock`, `swiss-tick`, `swiss-pulse`, `swiss-glass`, `swiss-out`).
- No competitor named. No real person's likeness: all figures are generic polykit characters. No fake numbers: every stat is sourced below, nothing about our own users.
