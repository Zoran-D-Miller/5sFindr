# 04_queue-review: queue the week and hand it to Zoran

One job: write the unapproved queue and the review checklist.

## Inputs
- Working (this run): `content/<week>/PLAN.md`, `content/<week>/posts/`
- Working (this run): open notes from stage 03
- Reference (every run): `content/PLAYBOOK.md`, "Honesty rules"

## Process
Run in `content/studio/`:

```bash
npm run queue <week>
npm run publish:dry -- --week <week> --now <a time in the week, e.g. 2026-11-24T18:35+02:00>
```

Check the queue: one item per platform per post, the right SAST times, captions and hashtags complete, alt text present, `ai_label: true` and an AI line in the caption on every AI post. It must be **unapproved** (`"approved": false`). The dry run should show the week as HELD.

Then the checklist. Write `content/<week>/REVIEW.md`: first **"Decisions only you can make this week"** (anything that promises something, uses a real person, or is borderline), then the per-post table (truth, scarcity, plain line, hook formula, loop closed by second 8–10, one CTA that matches the end card, voice + glitches still clear (and any ⚠ transcript lines), sound design only (no music), captions match, copy OK). End with: *"When you're happy, say `approve <week>` (or `approve <week> except 05, 07 on TikTok`)."*

Tell Zoran in a few lines: the 10 posts (one line each), the decisions waiting for them, where to watch the renders (`content/<week>/posts/*/*.mp4`, `slides/`), and that nothing posts until they say "approve <week>". Commit only if they ask (on a branch, never `main`).

## Outputs
- `queue.json` (unapproved), `REVIEW.md` -> `content/<week>/`

## Check
**Zoran** watches the renders and reads `REVIEW.md`. The run stops here until they say "approve <week>" in chat.
