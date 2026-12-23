# REVIEW · low-poly ad trial (23 Dec 2026)

Watch these three, then reply "approve low-poly-trial" or tell me what to change. Nothing is queued or posted.

| Watch | What to check |
|---|---|
| `reel-9x16.mp4` (34 s) | Hook card on frame 0 (it's the cover), brand mark + AI chip top corners, end card, end line |
| `ad15-9x16.mp4` (15 s) | The jump cut at 8.4 s (masked with a tick), the shorter end line |
| `ad15-4x5.mp4` (15 s) | The crop (top numbers kept), mark + chip rotated on the side edges |
| `stills/` | Covers + end cards |

## Decisions only you can make

1. **End-line voice match.** The script notes said luvvoice "Guy (Male)", but luvvoice was already set to
   **English (South Africa) · Luke (Male)**, so I used Luke. Listen to the end line against the clip's voice. If it
   doesn't match, tell me the voice name and I'll remake it (two minutes).
2. **"World Cup" in paid ads.** The voice says "2006 World Cup" (a FIFA trademark). Factual use in organic posts is
   normal. For paid Meta ads, the ad text avoids it, but the audio can't. Fine as is, or should I cut that phrase from
   the ad cuts?
3. **Faces / Canva licence.** You said the visuals were "Canva, I think". Canva lets you use its AI output in
   commercial work, ads included. Please confirm it was Canva's AI (Magic Media / Dream Lab) and that every face
   (moustache hero, #9, #7, doctor) is AI-made, not a photo of a real person.
4. **CTA.** Organiser: "Start the game yourself · Post your game free · 5sfindr.com/organise". The feed had 0 upcoming
   games today, so a player CTA ("Find a game") would overpromise. Switch to a player CTA once there are real games.
5. **Queue.** Not added. The open weeks' `queue.json` belong to the holiday batch (another session), and editing them
   here would clash. Once you approve, I'll add it to the first free slot of the next week I plan (suggested:
   Sat 9 Jan, TikTok + IG Reel 18:30).

## What changed vs the source clip

- Picture and sound untouched (your call: you like the look and the South African voice).
- Added: hook card (0–1.2 s), 5sFindr mark + "AI voice · AI visuals" chip, a Cyber-Swiss end card (grid, hairlines,
  pitch-green CTA block), the end line in the same luvvoice voice, and the new Swiss sfx.
- No extra subtitles: the clip's own captions already cover every word.

## New house sound: "Swiss" set

`studio/scripts/audio_tools.py` can now write a minimal set (`{"set": "swiss"}`): `swiss-tick`, `swiss-pulse`,
`swiss-air`, `swiss-out`, `swiss-glass` (inharmonic, not a note), `swiss-scan`, `swiss-lock`. Still no music.
This reel uses lock / tick / glass / out. Making it the default for weekly shorts (voice.mjs, the "machine" bed,
VOICE.md) is a separate change: I've proposed it as its own task.

## Flags

- `content/PLAYBOOK.md` still says the CTA is the waitlist ("Get on the list"). The app is open now. I didn't touch it.
- Canva's limit: for future low-poly episodes we need a free, unlimited tool. Blender (free, GPL, local) with scripted
  scenes is the obvious one.
- Source clip + its two notes are in `source/` (gitignored, not committed: the style guide names another creator).

## Rebuild

```bash
cd content/studio && npx remotion render src/index.ts LowPolyTrial ../ads/low-poly-trial/reel-9x16.mp4 --props=../ads/low-poly-trial/props.json --public-dir=../ads/low-poly-trial
```

Use `props-ad15.json` / `props-ad15-4x5.json` for the cuts. The sfx come from
`echo '{"dir":"../ads/low-poly-trial/sfx","set":"swiss"}' | .kokoro-venv/bin/python scripts/audio_tools.py sfx`.
