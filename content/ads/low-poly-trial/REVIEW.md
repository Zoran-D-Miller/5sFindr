# REVIEW · low-poly ad trial (23 Dec 2026)

**Approved by Zoran, 24 Dec 2026.** The reel is queued as W52 post 06: Fri 25 Dec 18:30 SAST, TikTok draft (Zoran taps Post) + IG/FB Reels.

## Decisions (24 Dec)

1. **End-line voice:** Luke (luvvoice en-ZA) matches. It was 15–20% quieter: now compressed and lifted about +4.5 dB.
2. **"World Cup":** kept. It's a factual reference to a 2006 event (nominative use), in organic posts and the ad cuts.
   The Meta ad text still avoids the phrase, to stay clear of trademark review on paid placements.
3. **Faces:** all AI-generated with Canva AI. Commercial use is allowed. Canva's limit runs out fast, so future
   episodes need a free, unlimited image tool (proposed as a separate task).
4. **AI labels:** dropped from the screen and the captions (this trial and all future content). The platform flags stay:
   IG "AI info" (set by the publisher) and TikTok's "AI-generated content" toggle, because both platforms' rules
   require them for a realistic AI voice. Facebook has no API flag, so FB carries no label (accepted risk).
5. **CTA:** organiser "Post your game free · 5sfindr.com/organise". The feed has 0 upcoming games, so no player CTA yet.
   PLAYBOOK.md's waitlist funnel is replaced by the launch funnel (organiser CTA by default, player CTA once games exist).

## What changed vs the source clip

- Picture and sound untouched (your call: you like the look and the South African voice).
- Added: hook card (0–1.2 s), 5sFindr mark, a Cyber-Swiss end card (grid, hairlines,
  pitch-green CTA block), the end line in the same luvvoice voice, and the new Swiss sfx.
- No extra subtitles: the clip's own captions already cover every word.

## New house sound: "Swiss" set

`studio/scripts/audio_tools.py` can now write a minimal set (`{"set": "swiss"}`): `swiss-tick`, `swiss-pulse`,
`swiss-air`, `swiss-out`, `swiss-glass` (inharmonic, not a note), `swiss-scan`, `swiss-lock`. Still no music.
This reel uses lock / tick / glass / out. Making it the default for weekly shorts (voice.mjs, the "machine" bed,
VOICE.md) is a separate change: I've proposed it as its own task.

## Flags

- Canva's limit: for future low-poly episodes we need a free, unlimited tool. Blender (free, GPL, local) with scripted
  scenes is the obvious one.
- Source clip + its two notes are in `source/` (gitignored, not committed: the style guide names another creator).

## Rebuild

```bash
cd content/studio && npx remotion render src/index.ts LowPolyTrial ../ads/low-poly-trial/reel-9x16.mp4 --props=../ads/low-poly-trial/props.json --public-dir=../ads/low-poly-trial
```

Use `props-ad15.json` / `props-ad15-4x5.json` for the cuts. The sfx come from
`echo '{"dir":"../ads/low-poly-trial/sfx","set":"swiss"}' | .kokoro-venv/bin/python scripts/audio_tools.py sfx`.
