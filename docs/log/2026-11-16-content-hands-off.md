# Update 2026-11-16: content engine goes hands-off (AI voice + auto-publish; nothing live yet)
On branch `content-engine` (PR #9, not merged). Zoran chose **Kokoro AI voice** (no recording) and has IG Professional
linked to the FB Page.
- **New weekly loop:** `/content-week` makes the week (posts, `voText` → `npm run voice` → render → `npm run queue`,
  unapproved) → Zoran watches and says **"approve W48"** (optionally "except 05" / "07 not on TikTok") → Claude runs
  `npm run approve` (uploads to Supabase Storage bucket `content-media`, hash-approves `queue.json`, pushes it to the
  **`content-queue`** branch) → the GitHub Action `.github/workflows/content-publish.yml` (cron every 15 min) posts
  IG Reels/carousels + FB Page Reels/photos, and uploads TikTok videos to the **inbox as drafts** 30 min early with the
  caption on a GitHub issue → Zoran taps Post (~1 min/day) → replies/DMs stay manual.
- **AI voice:** Kokoro (Apache-2.0) via `kokoro-onnx` on CPU, voice `bm_george` (`content/voice.json`; samples via
  `npm run voice -- --samples`). Setup: `npm run voice:setup` (Python 3.12 venv + ~350 MB models, gitignored).
  AI label everywhere: on-screen AI VOICE chip, "AI voiceover." caption line, IG `is_ai_generated`, TikTok toggle in-app.
- **Fail-safes:** repo variable `CONTENT_PUBLISH_ENABLED=true` is the on switch (absent = dry runs only); only
  approved + hash-matching queues post; claim-before-post, no blind retries, >3 h late = skipped.
- **W47:** re-voiced and re-rendered; `content/2026-W47/queue.json` (25 items, unapproved). W47's dates are already
  passing, so it's a test week, not one to approve.
- **Waiting on Zoran:** `content/AUTOPOST-SETUP.md` (Supabase service key in `content/.env.local`; Meta app → Live +
  `connect.mjs meta`; TikTok app + Sandbox/review + `connect.mjs tiktok`; merge PR #9; set the switch). Possible
  blockers flagged there: Meta may ask for review before Live; TikTok wants a Terms URL (no `/terms` page yet).
