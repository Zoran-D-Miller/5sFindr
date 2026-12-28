# Low-poly ep02 · They Asked Every Saturday

- **Day:** not scheduled. Draft, waiting for Zoran ("approve lowpoly-ep02").
- **Pillar:** Cape Town 5s culture (Robben Island heritage) → organiser CTA
- **Format:** Low-poly fact short (hook fact → "You see," simple cause → escalate → joke ending), built in-house with polykit (three.js in Remotion), wrapped in the 5sFindr look like the trial
- **Where and when (SAST):** TikTok · IG Reel · FB Reel (organic), 18:30 slot like the trial
- **Footage:** all shots drawn in code (`content/studio/src/polykit/`), body spec in `body.json`. No stock, no AI image tool, no real people.
- **Status:** draft, not queued

**Hook formula:** Pattern break ("They asked every Saturday."), coordinates kicker (Robben Island · 33.81° S, 18.37° E · 1964).

## Renders

| File | Size | Length | Use |
|---|---|---|---|
| `reel-9x16.mp4` | 1080×1920 | 37.5 s | TikTok, IG Reels, FB Reels (organic) |
| `stills/reel-9x16-cover.png` | 1080×1920 | frame 0 | Cover (the hook) |

No 15 s ad cuts yet (the trial had them); make them if this one goes to ads.

## Voice lines (AI voice: luvvoice, English (South Africa) · Luke (Male))

| File | Who | Line |
|---|---|---|
| `vo/narration.wav` | Narrator | From December nineteen sixty-four, prisoners on Robben Island, just off Cape Town, asked to play football. Every single Saturday. For years, the answer was no. When they finally got a yes, they didn't just kick a ball around. You see, a league needs fixtures, referees, and someone keeping score. So they built all of it: the Makana Football Association. Nine clubs, three leagues, and the FIFA rulebook, one of the few books in the prison library. More than half the prisoners took part, across political lines. In two thousand and seven, FIFA made them honorary members. So they ran a full league from prison. And you can't organise one game on a Tuesday? |
| `vo/endline.wav` | Narrator | Start the game yourself. Post it free at Fives Finder dot com. |

## Caption: TikTok

They asked every Saturday.

From December 1964, prisoners on Robben Island asked to play football every Saturday. For years the answer was no. When they got a yes, they built a whole league: the Makana Football Association, 9 clubs, 3 leagues, run by the rulebook.

So what's stopping your Tuesday game? 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise

Hashtags: #capetown #robbenisland #5aside #capetownfootball #5sfindr

## Caption: Instagram + Facebook

They asked every Saturday.

From December 1964, prisoners on Robben Island asked to play football every Saturday. For years the answer was no. When they got a yes, they built a whole league: the Makana Football Association, 9 clubs, 3 leagues, run by the rulebook.

So what's stopping your Tuesday game? 👇

5sFindr (said Fives Finder) is free for people who run 5-a-side in Cape Town: one link for the group, players tap “I'm in”, no app needed. Run a game? Post it free: 5sfindr.com/organise (link in bio)

Hashtags (IG, end of caption): #capetown #robbenisland #capetownfootball #5aside #fivesfootball #footballhistory #southafrica #5sfindr

## Ad copy (Meta, for when there's budget)

- **Primary text:** They ran a full league from Robben Island. You can run one game. 5sFindr is free for anyone who runs 5-a-side in Cape Town: one link, players tap “I'm in”, no app needed.
- **Headline:** Post your game free
- **Description:** 5sfindr.com/organise
- **Button:** Learn more → `https://5sfindr.com/organise?utm_source=meta&utm_medium=paid&utm_campaign=lowpoly-ep02`
- **AI:** no visible label. Meta's "AI info" toggle stays on for the AI voice.
- Ad text avoids "FIFA" (trademark). The voice still says it twice (rulebook, honorary membership), as fact.

## Alt text

Vertical video in a low-poly 3D game style. Opening card: "They asked every Saturday." Robben Island seen from the sea with Table Mountain behind. Low-poly prisoners in khaki line up in a walled yard and ask to play; a calendar fills with red crosses on every Saturday. Then a yes: they play, a chalkboard fills with fixtures and a league table, nine team shirts appear, a red rulebook glows on a library shelf, a crowd of players gathers and a gold trophy spins for the 2007 honorary membership. Ends on a calendar with Tuesday circled and "Start the game yourself. Post your game free, 5sfindr.com/organise."

## Fact check

- Requests to play every Saturday from December 1964; league formed in 1966 and ran to 1973; 9 clubs in 3 leagues; the FIFA rulebook was one of the few books in the prison library; more than half the inmates took part, across ANC and PAC lines; FIFA honorary membership in 2007: https://en.wikipedia.org/wiki/Makana_F.A.
- FIFA honorary membership 2007 and the story behind it: https://www.theguardian.com/world/2007/nov/11/football.film
- Not used on purpose: the names of famous former inmates (no real people in the film or captions).

## Notes and honesty check

- CTA is the organiser one ("Post your game free"). On 25 Dec 2026 the `matches` table had **0 upcoming games** (`kickoff_at > now()`), so "Find a game" would promise something that isn't there yet. Switch to the player CTA once there are real games.
- Product claims: one link, players tap “I'm in”, no app needed. True since 21 Dec 2026 (full app open).
- AI: no on-screen chip or caption line. Platform flags only: IG "AI info" (publisher) and TikTok "AI-generated content" toggle.
- No music. Sound: narration + Swiss set only (`swiss-lock`, `swiss-tick`, `swiss-glass`, `swiss-out`).
- No competitor named. No real person's likeness: all figures are generic polykit characters. No fake numbers: every stat is sourced below, nothing about our own users.
