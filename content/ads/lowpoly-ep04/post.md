# Low-poly ep04 · The Fix Has A Ball In It

- **Day:** not scheduled. Draft, waiting for Zoran ("approve lowpoly-ep04").
- **Pillar:** 5s health facts (mental health) → organiser CTA
- **Format:** Low-poly fact short (hook fact → "You see," simple cause → escalate → joke ending), built in-house with polykit (three.js in Remotion), wrapped in the 5sFindr look like the trial
- **Where and when (SAST):** TikTok · IG Reel · FB Reel (organic), 18:30 slot like the trial
- **Footage:** all shots drawn in code (`content/studio/src/polykit/`), body spec in `body.json`. No stock, no AI image tool, no real people.
- **Status:** draft, not queued

**Hook formula:** Pattern break ("The fix has a ball in it."), coordinates kicker (New Haven · 41.31° N, 72.93° W · 2018).

## Renders

| File | Size | Length | Use |
|---|---|---|---|
| `reel-9x16.mp4` | 1080×1920 | 30.8 s | TikTok, IG Reels, FB Reels (organic) |
| `stills/reel-9x16-cover.png` | 1080×1920 | frame 0 | Cover (the hook) |

No 15 s ad cuts yet (the trial had them); make them if this one goes to ads.

## Voice lines (AI voice: luvvoice, English (South Africa) · Luke (Male))

| File | Who | Line |
|---|---|---|
| `vo/narration.wav` | Narrator | If you've had a rough month, the fix might have a ball in it. Researchers looked at one point two million Americans and counted their bad mental health days. People who exercised had about forty percent fewer than people who didn't. And the biggest link of all was team sports. You see, a run moves your body. A team game adds people who expect you to show up, and someone to blame for the goal. The sweet spot was about forty-five minutes, three to five times a week. So no, five-a-side won't fix your life. But it gives the group chat something better to talk about. |
| `vo/endline.wav` | Narrator | Start the game yourself. Post it free at Fives Finder dot com. |

## Caption: TikTok

The fix has a ball in it.

A study of 1.2 million US adults found people who exercised had about 40% fewer bad mental health days than people who didn't, and team sports had the biggest link of all. Sweet spot: about 45 minutes, 3–5 times a week.

What does your group chat talk about? 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise

Hashtags: #capetown #5aside #capetownfootball #mentalhealth #5sfindr

## Caption: Instagram + Facebook

The fix has a ball in it.

A study of 1.2 million US adults found people who exercised had about 40% fewer bad mental health days than people who didn't, and team sports had the biggest link of all. Sweet spot: about 45 minutes, 3–5 times a week.

What does your group chat talk about? 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise (link in bio)

Hashtags (IG, end of caption): #capetown #capetownfootball #5aside #fivesfootball #mentalhealth #teamsports #footballfacts #5sfindr

## Ad copy (Meta, for when there's budget)

- **Primary text:** Team sports had the biggest link to fewer bad mental health days. 5sFindr is free for anyone who runs 5-a-side in Cape Town: one link, players tap “I'm in”, no app needed.
- **Headline:** Post your game free
- **Description:** 5sfindr.com/organise
- **Button:** Learn more → `https://5sfindr.com/organise?utm_source=meta&utm_medium=paid&utm_campaign=lowpoly-ep04`
- **AI:** no visible label. Meta's "AI info" toggle stays on for the AI voice.
- Observational study: the script and copy say "link", never "cure". Meta may treat mental-health wording as sensitive; keep the ad text as written.

## Alt text

Vertical video in a low-poly 3D game style. Opening card: "The fix has a ball in it." A man slumps on the couch. A huge crowd of tiny figures stands for 1.2 million people, and a calendar fills with bad days. A bar chart shows about forty percent fewer bad days for people who exercise. A lone runner, then a five-a-side team in bibs. A stopwatch and a week calendar mark forty-five minutes, three to five times a week. Back on the couch, his phone fills with "I'M IN" messages. Ends: "Start the game yourself. Post your game free, 5sfindr.com/organise."

## Fact check

- Chekroud et al. 2018, Lancet Psychiatry: 1.2 million US adults (BRFSS 2011, 2013, 2015). People who exercised had 1.49 fewer poor mental health days a month, 43.2% fewer than those who didn't; team sports had the largest association (22.3% lower); best at about 45 min, 3–5 times a week: https://pubmed.ncbi.nlm.nih.gov/30099000/
- Press release with the same figures: https://www.eurekalert.org/news-releases/672552
- Observational, so the script says "link" and rounds 43% down to "about forty percent".

## Notes and honesty check

- CTA is the organiser one ("Post your game free"). On 25 Dec 2026 the `matches` table had **0 upcoming games** (`kickoff_at > now()`), so "Find a game" would promise something that isn't there yet. Switch to the player CTA once there are real games.
- Product claims: one link, players tap “I'm in”, no app needed. True since 21 Dec 2026 (full app open).
- AI: no on-screen chip or caption line. Platform flags only: IG "AI info" (publisher) and TikTok "AI-generated content" toggle.
- No music. Sound: narration + Swiss set only (`swiss-lock`, `swiss-tick`, `swiss-glass`, `swiss-out`).
- No competitor named. No real person's likeness: all figures are generic polykit characters. No fake numbers: every stat is sourced below, nothing about our own users.
