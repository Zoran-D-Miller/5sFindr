# 5sFindr content engine

Free organic social is the growth engine until there's budget for ads (GROWTH-STRATEGY.md §7a, §11).
**Claude makes → Zoran approves → auto-publish → Zoran taps Post on TikTok → Zoran replies by hand.**
Zoran never records: the shorts use a free local AI voice (Chatterbox, with Kokoro as the fallback: `VOICE.md`). Instagram and the Facebook Page post
from a free GitHub Action. TikTok gets drafts in the inbox, because unaudited apps can't post publicly.
**Nothing posts until Zoran has finished `AUTOPOST-SETUP.md` and says "approve <week>" in chat.**
Replies, comments and DMs are never automated.

The pipeline, folder layout and weekly timetable are in `CONTEXT.md`. This file is the reference for commands,
posting, footage and licences.

## Commands and posting

### Commands (run in `content/studio/`)

```bash
npm install
```

```bash
npm run voice:setup
```

```bash
npm run voice 2026-W47
```

```bash
npm run render:week 2026-W47
```

```bash
npm run render:week 2026-W47 -- --only 03
```

```bash
npm run render:week 2026-W47 -- --preview
```

```bash
npm run queue 2026-W47
```

```bash
npm run publish:dry -- --week 2026-W47 --now 2026-11-17T18:35+02:00
```

```bash
npm run approve 2026-W47 -- --exclude 05,07/tiktok
```

```bash
npm run studio
```

- `npm run voice:setup` is one-time: a Python venv with kokoro-onnx plus ~350 MB of model files. `npm run voice -- --samples` writes the same line in 9 voices to `content/voice-samples/` so you can pick one for `voice.json`.
- `npm run voice <week>` turns each short's `voText` lines into `vo/*.wav`. It only redoes lines whose text or voice changed (`--force` redoes all), then sets `"aiVoice": true`. Re-render afterwards: each beat stretches to fit its line.
- `--only 03` (voice and render) works on the posts whose folder starts with `03`. `--preview` renders the carousels plus one still per beat of each short, about 1 minute instead of 10+.
- `npm run queue <week>` (re)writes `queue.json` from each `post.md` ("Where and when (SAST)", captions, hashtags, alt text). It's always unapproved.
- `npm run publish:dry` prints what the publisher would post at `--now` (default: now), with no network calls. Unapproved weeks show as HELD.
- `npm run approve` is **only run when Zoran says "approve <week>" in chat**. `--dry-run --out-root <dir>` writes an approved copy elsewhere to test with, with no upload and no git.
- `npm run studio` opens Remotion Studio to tweak templates live. Start it with `-- --public-dir ../2026-W47` to hear the voice lines.
- Rendering runs locally and costs nothing. The first run downloads Chrome Headless Shell (~100 MB) into `studio/node_modules`.

### Posting (automatic after `AUTOPOST-SETUP.md`)

- **Instagram + Facebook Page:** posted by the GitHub Action at the times in `queue.json`. Reels go to IG and FB, and carousels go out as an IG carousel plus a FB multi-photo post, both with alt text. AI-voice posts get Meta's "AI info" label on IG (API flag). The caption carries a short AI line; nothing on screen (since 29 Dec 2026).
- **TikTok:** the Action uploads the video to your **TikTok inbox** 30 min before the post time. You get a TikTok notification, plus a comment on the "Content publisher" GitHub issue with the caption. In the app: paste the caption, turn on "AI-generated content", keep the original sound (never add music or a trending sound), then Post. Carousels stay off TikTok (photo mode is optional and manual).
- Cover: `cover.png` (frame 0 = the hook) becomes the IG Reel cover.
- Times come from each `post.md` (SAST). Default: TikTok 18:00, IG Reels 18:30, carousels 12:30 on weekdays and 10:00 at weekends.
- Results: `content/<week>/published.json` on the `content-queue` branch (status and link per item).
- **Manual fallback** (before setup, or if an API is blocked): Meta Business Suite → Planner for IG + FB (paste caption, hashtags, alt text; "AI info" on for AI-voice posts). TikTok: tiktok.com/tiktokstudio/upload → Schedule.

### Replies and stories (Zoran, ~15 min a day)

- Answer every comment in the **first hour** after a post. That's when the algorithms decide reach.
- "LINK" / "how do I join" comments get a manual DM with 5sfindr.com (and the organiser path for organisers).
- Stories: one a day, from the ideas in `PLAN.md` (polls, behind the scenes, area questions). Use your own phone footage and voice. Stories are where the "inner circle" feeling lives.
- Copy good questions and objections into GROWTH-STRATEGY.md. They're product research.

## Footage sources (say which in every post.md)

- **Product screens:** for now these are **mocked screens** in `studio/src/components/Phone.tsx`. They copy the real `MatchCard`, `/m/<slug>` invite page and `Avatar` markup, with fictional names and public venues from `supabase/seed.sql`. They show planned S2/S3 copy where noted. Once S1 sets up the demo Supabase project, swap in real screen recordings (`clip` visuals).
- **Stock:** Pexels/Pixabay only (free licences). Download into `<week>/clips/` and use `{"kind":"clip","src":"clips/x.mp4"}`.
- **People:** never use `z-seed profiles images/` (they may be real people) unless Zoran confirms consent.
- **AI video:** only in the cinematic pipeline (`cinematic/README.md`), always disclosed in the description, never shown as real users.

## Licences

- Remotion is free for individuals and companies of up to 3 people (remotion.dev/license). Fine for 5sFindr now; recheck if the team grows.
- Fonts (Anton, Big Shoulders Stencil, IBM Plex Mono, Inter) are Google Fonts under the OFL. Free for commercial use.
- Kokoro-82M (model weights) and kokoro-onnx are Apache-2.0, and Chatterbox-Turbo is MIT: free for commercial use, no
  attribution needed in posts. faster-whisper (the line checker) is MIT; pedalboard (the polish step) is GPL-3.0 and only
  used as a tool.
- Posting stays on free tiers: GitHub Actions (public repo), Supabase Free Storage, and the Meta and TikTok APIs.

## How to add a template

Templates are React in `studio/src`. The input shapes live in `studio/src/types.ts`:

- Carousel slides: `cover`, `point`, `stat`, `list`, `compare`, `cta`.
- Short visuals: `type`, `phone` (screens `feed`, `invite`, `fill`, `chat`), `stat`, `list`, `clip`, `map`.

Wrap a word in `*asterisks*` to make it pitch green. Add a new kind in `types.ts`, render it in `Carousel.tsx` / `Short.tsx`, and document it here.
