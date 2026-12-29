# Update 2026-11-15 (later): content engine built (nothing posted, nothing committed)
- **`content/`** is the weekly engine. Start with `content/README.md`. Also: `PLAYBOOK.md` (pillars, cadence, look, hooks,
  honesty rules) and `VOICE.md` (recording + `npm run vo`; Chatterbox and OpenVoice V2 are both MIT, so cloning is optional).
- **`content/studio/`** is a Remotion 4.0.539 project (pinned; free licence for ≤3 people). One toolchain for everything:
  - `Carousel`: 1080×1350 PNG stills (cover, point, stat, list, compare, cta).
  - `Short`: 1080×1920 MP4. Hook on screen from frame 0, burned-in captions, per-beat voice lines that stretch the beat,
    brand end card, TikTok/Reels safe zones.
  - `Cinematic`: AI clips + real-UI corner pin or insert. Exports 9:16, 4:5 and 1:1.
  - `npm run render:week <week>` (`--only NN`, `--preview`) and `npm run vo <week>`. Remotion bundles its own ffmpeg, so no install.
- **Product footage:** **mocked screens** (`studio/src/components/Phone.tsx`) copied from the real `MatchCard`, `/m/<slug>`
  and `Avatar` markup, with fictional names and seed venues. Local Supabase wasn't possible (no Docker on this Mac). Swap in
  screen recordings once S1 makes the demo project.
- **`/content-week`** (`.claude/commands/content-week.md`) plans, writes and renders the next week's 10 posts. The root
  `.gitignore` now tracks `.claude/commands/` (everything else in `.claude/` is still ignored).
- **Week 2026-W47 drafted:** `content/2026-W47/` has 7 shorts + 3 carousels, each with a script, voice lines, captions,
  hashtags and alt text. `PLAN.md` holds the calendar (TikTok 18:00 daily, Reels 18:30, carousels 12:30), daily story
  ideas and the reply routine. `REVIEW.md` is Zoran's checklist. Drafts render silent with captions until Zoran records.
  **Waiting on Zoran:** 09 (the 500 founding-numbers promise), the "founding perks free for your first year" wording,
  and slide 01 of 02 ("I'm in" is S2).
- **`content/cinematic/`:** generator research (15 Nov), pipeline, guardrails, Meta/TikTok AI-label rules,
  `CHARACTERS.md` (3 fictional characters) and 3 concepts with full prompt packs and ready edits:
  - c1 Coordinates: ready now.
  - c2 Numbered: only after S5 + Zoran's OK.
  - c3 Lights on: area unlock; the best ad candidate.
  Recommendation: **Google Flow / Veo** (50 free credits/day, visible watermark) as primary, **Runway** (125 one-time
  credits, commercial use allowed on free) as secondary. Kling and Pika free tiers don't allow commercial use.
  Zoran generates the clips in the web apps.
- Meta rule (checked 15 Nov): non-political ads get an automatic "AI info" label when AI is detected (photorealistic AI
  people can be labelled next to "Sponsored"). Self-disclosure is mandatory only for political/social-issue ads.
  Organic IG/FB and TikTok ask creators to label realistic AI. We always label + show an on-screen chip.
