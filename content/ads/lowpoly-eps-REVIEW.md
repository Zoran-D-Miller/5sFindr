# REVIEW · low-poly episodes 02–04 (25 Dec 2026)

**Not approved yet. Nothing queued.** Say "approve lowpoly-ep02" (or 03 / 04) to queue one.

Same format as the approved trial (`low-poly-trial/`): hook card → low-poly fact short → Cyber-Swiss end card.
New this time: the shots are drawn by our own code (polykit, three.js in Remotion), so no Canva/AI image limit.

| Ep | Story | Length | Cover |
|---|---|---|---|
| 02 | **They asked every Saturday.** Robben Island prisoners asked to play football every Saturday from 1964, then built a full league (Makana FA). Joke: "And you can't organise one game on a Tuesday?" | 37.5 s | ![](lowpoly-ep02/stills/reel-9x16-cover.png) |
| 03 | **Jogging is the slow way.** Copenhagen study: football built ~2% shin bone density in 14 weeks, running less. Joke: "But your shins are bored." | 31.1 s | ![](lowpoly-ep03/stills/reel-9x16-cover.png) |
| 04 | **The fix has a ball in it.** 1.2 million Americans: exercisers had ~40% fewer bad mental health days, team sports the biggest link. Joke: "It gives the group chat something better to talk about." | 30.8 s | ![](lowpoly-ep04/stills/reel-9x16-cover.png) |

Mid-shot stills: `lowpoly-epNN/stills/shot-*.png`. End card: `lowpoly-epNN/stills/reel-9x16-endcard.png` (both half size; covers are full 1080×1920).

## Decisions I made (change any)

1. **CTA:** organiser ("Post your game free · 5sfindr.com/organise"). `matches` had 0 games with `kickoff_at > now()` on 25 Dec.
   The end line reuses the trial's luvvoice line ("Start the game yourself. Post it free at Fives Finder dot com.").
2. **Voice:** luvvoice, English (South Africa) · Luke (Male), same as the trial. Pauses squeezed (max 0.3 s) and
   sped up 5%, levelled to −16 dBFS (reels measure −17.2 to −17.3 dB active; the trial was −16.7). All under 11 MB. Whisper check: ep03 0.97, ep04 0.99, **ep02 0.65** (see flags).
3. **Cape Town angle:** ep02 is set on Robben Island (Table Mountain behind). ep03/04 have no natural Cape Town fact, so
   the angle is in the captions and CTA only (5-a-side in Cape Town).
4. **No real people:** ep02 names no former inmates. All figures are generic polykit characters.
5. **Trademarks:** the voice says "FIFA" (ep02) as fact; the Meta ad text avoids it, same rule as "World Cup" in the trial.
6. **No 15 s ad cuts** this round (the trial had them). Easy to add if one goes to ads.

## Flags: please check

- **ep02 pronunciation:** whisper heard "present" for "prison" and "Mcconnell" for "Makana". Captions show the right
  words, but listen to the "Makana Football Association" and "prison library" lines. If it sounds off, I'll re-voice those lines.
- **ep02 tone:** Robben Island is heritage. The joke points at the viewer, not the prisoners. Your call if it lands.
- **ep04:** mental-health claim. Observational study, so it says "link", never "cure" or "fix" as a promise.
  Meta can treat mental-health ad text as sensitive.

## New tooling (in this PR)

- `studio/src/polykit/PolyEpisode.tsx`: a whole episode from one JSON (`body.json`): shots, timed captions, narration, sfx.
- `studio/src/polykit/sets.ts`: new sets: island, yard, calendar, board, shelf, float (cross, whistle, shirts, trophy,
  bone, clipboard, stopwatch, phone, ball), track, crowd, chart. `scenes.ts` registers them; `PolyStill` takes
  `variant` / `object` / `tint`.
- `studio/src/polykit/hero.ts`: optional `Look` (colours, moustache, hair, shirt number) + poses run, kick, jump, point.
  Default look renders as before.
- `studio/scripts/lowpoly_vo.py`: luvvoice MP3 → squeezed, levelled `vo/narration.wav` + whisper word timings
  (`vo/words.json`) for caption timing.

## Rebuild (sandbox off, from `content/studio`)

```bash
PY=.kokoro-venv/bin/python   # main checkout; from a worktree, point at the main checkout's venv
$PY scripts/lowpoly_vo.py ../ads/lowpoly-ep02 1.05
echo '{"dir":"../ads/lowpoly-ep02/sfx","set":"swiss"}' | $PY scripts/audio_tools.py sfx
npx remotion render src/index.ts PolyEpisode ../ads/lowpoly-ep02/body.mp4 --props=../ads/lowpoly-ep02/body.json --public-dir=../ads/lowpoly-ep02 --gl=angle --crf=16
npx remotion render src/index.ts LowPolyTrial ../ads/lowpoly-ep02/reel-9x16.mp4 --props=../ads/lowpoly-ep02/props.json --public-dir=../ads/lowpoly-ep02 --crf=23
```

Renders (mp4) and sfx are gitignored, so they're only in this worktree:
`.claude/worktrees/strange-mccarthy-0faa67/content/ads/lowpoly-ep0N/reel-9x16.mp4`.
