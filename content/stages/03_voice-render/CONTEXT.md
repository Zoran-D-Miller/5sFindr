# 03_voice-render: make the audio and video

One job: voice and render every post, and fix what looks or sounds wrong.

## Inputs
- Working (this run): `content/<week>/posts/`
- Reference (every run): `content/voice.json` (the settings)
- Only if voicing fails or set-up is missing: `content/VOICE.md`, "How it works"

Do NOT load: `PLAYBOOK.md`, `PRODUCT-BRIEF.md`, other weeks.

## Process
`$ROOT` is defined in `content/CONTEXT.md`, "Where files go".

```bash
cd content/studio && npm install && npm run voice <week> && node scripts/render-week.mjs <week> --preview
```

(First time on a machine: `npm run voice:setup`, then `npm run voice:setup -- --chatterbox`.) The voice settings live in `content/voice.json` (see `content/VOICE.md`). It takes ~10–15 minutes for a week, so run `npm run voice` in the background, logging to `$ROOT/.claude/logs/<week>-voice.log`. It prints which words it glitched. After it, read every `⚠ … may be off. Heard: "…"` line (the check runs on the clean line, before the glitches): listen to that WAV and, if it really is off, reword the `voText` (same text gives the same take) and re-run. Also listen to each finished short once: the hook, the reveal and the CTA must be clear through the glitches and effects. If a glitch eats a key word, move the `~mark~` or reword. When Zoran approves a take, copy the printed glitches into `~word:kind~` marks so a re-render sounds the same. If Chatterbox isn't set up, fall back with `--engine kokoro` and say so in REVIEW.md. Look at every slide and preview still: text fits, nothing overlaps the TikTok/Reels UI zones (bottom ~430 px, right ~150 px), the hook is readable at frame 0, and the plain line is present. Fix and re-run. Then render everything: `node scripts/render-week.mjs <week>` (run it in the background, logging to `$ROOT/.claude/logs/<week>-render.log`; ~1–2 minutes per short on this Mac).

## Outputs
- WAVs -> `content/<week>/vo/`
- mp4s, `cover.png`, `slides/` -> `content/<week>/posts/NN-slug/`

## Check
Claude looks at every slide and still, and clears or notes every `⚠` line. Anything left open goes to stage 04 for REVIEW.md.
