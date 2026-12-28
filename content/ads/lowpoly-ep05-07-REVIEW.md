# REVIEW · low-poly episodes 05–07 (27 Dec 2026)

**Not approved yet.** Queued in `2027-W01/queue.json` as Instagram trial reels (like W53 items 06–08), but W01 is unapproved, so nothing posts until you approve the week.

Same format as ep02–04: hook card → low-poly fact short → Cyber-Swiss end card. Organiser CTA.

| Ep | Slot (SAST) | Story | Length | Cover |
|---|---|---|---|---|
| 05 | Fri 8 Jan 18:30 · W01/06 | **Small pitch. More football.** English academy pilot (under-9s): 4-a-side vs 8-a-side gave 2× the passes, 3× the shots, 6× the goals. Joke: "If you never get the ball, it's not you. It's the other twenty-one players." | 30.2 s | ![](lowpoly-ep05/stills/reel-9x16-cover.png) |
| 06 | Sat 9 Jan 18:30 · W01/07 | **Born on a basketball court.** Montevideo 1930: a YMCA teacher with no full-size pitch wrote his own game (five a side, 40 min, keeper rules from water polo, goals from handball). It became futsal. Joke: "Your group chat is still waiting for someone to book the pitch." | 33.2 s | ![](lowpoly-ep06/stills/reel-9x16-cover.png) |
| 07 | Sun 10 Jan 18:30 · W01/08 | **Your friends are a health habit.** 148 studies, 308,849 people: stronger social ties, 50% better odds of survival. Joke: "Five-a-side is healthcare. Just with more shouting." | 33.4 s | ![](lowpoly-ep07/stills/reel-9x16-cover.png) |

Sources, captions, alt text: `lowpoly-epNN/post.md`. Mid-shot and end card: `lowpoly-epNN/stills/` (half size).

## Decisions I made (change any)

1. **CTA:** organiser ("Start the game yourself · Post your game free · 5sfindr.com/organise"). `matches` had 0 games with `kickoff_at > now()` on 27 Dec. End line reuses the ep02–04 luvvoice line.
2. **Slots:** 8 and 10 Jan are free days; 9 Jan has the 09:00 post, so ep06 takes its free 18:30 slot (3 days in a row; trial reels go to non-followers first).
3. **Voice:** luvvoice en-ZA Luke, rebuilt with `lowpoly_vo.py` (stereo, 5% faster, about −16.6 to −16.9 dB active). Whisper heard every word; ep06/07 scores (0.76 / 0.87) are low only because whisper writes numbers as digits.
4. **No names:** ep05 says "an English academy pilot" (the study is the Manchester United academy pilot); ep06 says "a YMCA teacher". No real people's likeness.
5. **Cape Town angle:** none of the three facts is from Cape Town, so it's in the end card, captions and hashtags only.

## Flags: please check

- **ep06 "futsal":** whisper heard "foot sell". Caption shows "futsal"; listen once.
- **ep07:** health claim. It's an observational review, so the script says "odds of survival" and "link", never "live longer" or "cure". Meta may treat it as health content in ads.
- **ep05:** the study is under-9 kids. The script says so ("under-nine players"); the joke about 21 other players is about 11-a-side.

## Pipeline notes

- body.json was timed by aligning the script to whisper's words (one-off helper, not in repo). Each episode's shot/caption list is in `lowpoly-epNN/spec.json` for re-timing.
- Caption emphasis words must be written as the matcher sees them (lowercase, no `×`, `-` or `'`): `2` not `2×`, `4aside`, `didnt`. ep03's `didn't` emphasis never coloured for that reason (not fixed here).

## Rebuild (sandbox off, from `content/studio`)

```bash
PY="../../../../../content/studio/.kokoro-venv/bin/python"   # main checkout's venv
$PY scripts/lowpoly_vo.py ../ads/lowpoly-ep05 1.05
echo '{"dir":"../ads/lowpoly-ep05/sfx","set":"swiss"}' | $PY scripts/audio_tools.py sfx
npx remotion render src/index.ts PolyEpisode ../ads/lowpoly-ep05/body.mp4 --props=../ads/lowpoly-ep05/body.json --public-dir=../ads/lowpoly-ep05 --gl=angle --crf=16 --timeout=90000
npx remotion render src/index.ts LowPolyTrial ../ads/lowpoly-ep05/reel-9x16.mp4 --props=../ads/lowpoly-ep05/props.json --public-dir=../ads/lowpoly-ep05 --crf=23 --timeout=90000
```

Renders (mp4) and sfx are gitignored; copies sit in this worktree and in `2027-W01/posts/NN-lowpoly-*/` for the publisher.
