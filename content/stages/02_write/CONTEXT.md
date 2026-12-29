# 02_write: script and caption each post

One job: turn each line of the plan into `props.json` and `post.md`.

## Inputs
- Working (this run): `content/<week>/PLAN.md`
- Working (this run): one `post.md` + `props.json` of the same format from the last week, as the shape to copy
- Reference (every run): `content/PLAYBOOK.md`: Hooks, The 5-part short, Voice, The funnel, Honesty rules, Hashtags
- Reference (every run): `content/VOICE.md`: "The effect library" only
- Reference (every run): `content/studio/src/types.ts` (field names)
- Regulars episodes only: `content/series/the-regulars/README.md`
- Cinematic shorts only: `content/cinematic/README.md`

Do NOT load: `LAUNCH-HANDOFF.md`, `PRODUCT-BRIEF.md`, the rest of `VOICE.md`.

## Process
For each post create `content/<week>/posts/NN-slug/`:
- `props.json`: template input. Shorts follow `ShortProps`, carousels `CarouselProps`, both in `content/studio/src/types.ts`. Use `*word*` for the pitch-green accent. Use real public places from `supabase/seed.sql` and fictional first names. Point `vo` paths at `vo/NN-hook.wav`, `vo/NN-b1.wav` … `vo/NN-end.wav`, and give each of those segments its spoken line as **`voText`** (the AI voice narrates and never pretends to be Zoran or a user). Shorts follow the **5-part script** in PLAYBOOK.md (hook → the pain in their words → the turn → the reveal → one action), 12–20 seconds, written by the **voice rules** there (short fragments, contractions, "Fives Finder", numbers as words; mark the words that should break down with `~word~` or `~word:stutter~` (stutter, pitch, wow, dropout, tapestop): a line with marks glitches only those words). `minSec` is only a floor for silent drafts: ≈ words ÷ 3, 1.6 for the hook. The voice sets the real length. Add **sound-design cues** with `"sfx"` on the hook, beats and end card (library and rules in `content/VOICE.md`): the console-era house set (original sounds in the spirit of early-2000s Xbox 360 / Halo UI: nostalgic, minimal, futuristic): `swiss-air` at frame 0, `swiss-out` at `"at": -0.45` on the end card, and at most 1 cue per segment, most beats silent (`swiss-glass` on a message arriving or a spot filling, `swiss-tick` on cuts and numbers, `swiss-pulse` before a reveal, `swiss-lock` on the CTA). **Never music**: no songs, beats, melodies or trending audio, ever (Zoran's rule).
- `post.md`: same sections as last week's posts. **Day** (`Tue 24 Nov`) and **Where and when (SAST)** (`TikTok 18:00 · IG Reel 18:30 · FB Reel`, or `IG 12:30 · FB 12:30` for carousels) must keep exactly that format, because `npm run queue` reads them. Footage source (mocked screens / screen recording / Pexels clip / AI), status. Voice-line table (`| \`vo/NN-b1.wav\` | line |`, the same text as `voText`). `## Caption: TikTok` and `## Caption: Instagram + Facebook`, each ending in a `Hashtags…:` line (write only "(…)" in the body for a platform the post skips), and `## Alt text` (one numbered line per slide for carousels). Finish with an honesty-check note naming anything unbuilt or anything Zoran must confirm.

Caption rules: the first line echoes the hook, so the caption keeps the mystery for one more second. Then what it is + "free" + Cape Town in plain words; "(said Fives Finder)" while the name is new; one question to drive comments. Then **one action, the same one as the end card** (PLAYBOOK.md → "The funnel"): the organiser CTA "Post your game free: 5sfindr.com/organise" by default, or "Find a game: 5sfindr.com" only once the feed has real upcoming games (check `matches`). TikTok captions say the URL plainly (links aren't clickable there); the shared IG + FB caption adds "(link in bio)". Never two CTAs, never "download". No on-screen AI chip; don't write an AI line in the caption either, because `npm run queue` adds it (Zoran, 29 Dec 2026). The platform AI flags are set by the queue/publisher and the TikTok toggle.

## Outputs
- `props.json`, `post.md` -> `content/<week>/posts/NN-slug/`

## Check
Claude confirms for each post: the caption, end card and last spoken line carry the same CTA; the voice-line table matches `voText`; the honesty note is there.
