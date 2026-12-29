# content: the weekly post pipeline

One run = one ISO week. Claude plans, writes, voices, renders and queues. Zoran approves. The GitHub Action publishes.

| Stage | Job | Writes to `content/<week>/` |
|---|---|---|
| [01_plan](stages/01_plan/CONTEXT.md) | pick the posts | `PLAN.md` |
| [02_write](stages/02_write/CONTEXT.md) | script and caption each post | `posts/NN-slug/props.json`, `post.md` |
| [03_voice-render](stages/03_voice-render/CONTEXT.md) | make the audio and video | `vo/`, mp4s, slides |
| [04_queue-review](stages/04_queue-review/CONTEXT.md) | unapproved queue + checklist | `queue.json`, `REVIEW.md` |
| [05_approve](stages/05_approve/CONTEXT.md) | only on Zoran's word | approved queue on the `content-queue` branch |

Read one stage at a time. Stages 01–04 run in one go; the hard stop is Zoran's review between 04 and 05.

**Two ICM rules broken on purpose.** Outputs go in the week folder, not `stages/*/output/`, because the scripts and the
publisher read them there. Stages 01–03 are checked and fixed by Claude in place; the results go in one `REVIEW.md`
instead of a `check.md` per stage.

## Status

- Local: `PLAN.md` = planned · mp4s or slides = rendered · `queue.json` = queued · `REVIEW.md` = waiting for Zoran.
- Approved: `git show origin/content-queue:content/<week>/queue.json` has `"approved": true`.
- Posted: `git show origin/content-queue:content/<week>/published.json` (status and link per item).

## The week (about 20 min of Zoran's time, plus ~1 min a day for TikTok and 15 min a day for replies)

| When | Who | What |
|---|---|---|
| Fri or Sat | Claude | **`/content-week`**: plans 10 posts, writes `content/<YYYY-Www>/`, voices the shorts (`npm run voice`), renders, writes `queue.json` (unapproved) and `REVIEW.md`. |
| Sat/Sun (~20 min) | Zoran | Watch the videos and slides (`REVIEW.md` lists the decisions only you can make). Then say **"approve W48"** in Claude Code, or "approve W48 except 05" / "except 07 on TikTok". |
| Right after | Claude | `npm run approve 2026-W48` (with `-- --exclude 05,07/tiktok` if needed): uploads the media, marks the queue approved, pushes it to the `content-queue` branch. |
| All week | GitHub Action | Every ~15 min: posts due Instagram + Facebook items, and drops each TikTok video in your TikTok inbox 30 min before its time, with the caption on the "Content publisher" GitHub issue. |
| Daily (~1 min) | Zoran | TikTok: open the draft, paste the caption, turn on "AI-generated content", keep the original sound, then Post. |
| Daily (~15 min) | Zoran | Replies, DMs and one or two stories. **Never automated.** |

## Where files go (Zoran's rule: nothing outside `5sFindr PWA/`)

Every file and folder this batch makes stays inside the `5sFindr PWA` folder. Never create anything in `Claude Code Projects/` next to it, and never in `/tmp` or a scratchpad if it's meant to survive.

- If the guard hook (`.claude/hooks/keep-inside.py`) blocks a command, fix the path; don't work around it.
- **Repo root**, from any checkout or worktree: `ROOT="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"`. Use `$ROOT` for paths instead of `../`, because inside a worktree `../` points at the wrong place.
- **A separate checkout for the week** (only if you need one): `git -C "$ROOT" worktree add "$ROOT/.claude/named-worktrees/5sFindr-<week>" -b content-<week> origin/main`. Never `../5sFindr-<name>`. If you're already in the app's session worktree (`.claude/worktrees/…`), just work there.
- **Week content**: `content/<week>/` in the checkout you're working in (that's where `voice`, `render-week`, `queue` and `approve` write anyway).
- **Logs from background jobs** (npm install, voice, render): `mkdir -p "$ROOT/.claude/logs" && … > "$ROOT/.claude/logs/<week>-<step>.log" 2>&1`. Never `../<name>.log`.
- **Scratch output** you'll throw away: the session scratchpad. Anything Zoran should see goes in `content/<week>/`.

## Guardrails (every stage)

- No fake scarcity, fake numbers, fake testimonials or fake users. Real mechanics only: area unlock at 50 players + 3 weekly games, founding numbers, founding organiser spots.
- AI is disclosed in the description plus the platform AI flags, never on screen (Zoran, 29 Dec 2026; `VOICE.md`). Never write a voice line that claims to be Zoran or a player.
- Never use `z-seed profiles images/` (may be real people) unless Zoran has confirmed consent.
- No competitor names in posts. No one else's footage without permission.
- AI cinematic shorts follow `content/cinematic/README.md`: disclosed in the description, never presented as real users, real UI composited (never AI UI).
- Never approve without Zoran's explicit "approve <week>", never set `CONTENT_PUBLISH_ENABLED`, never touch their tokens or secrets, and never reply to comments or DMs.

## Reference shelf

`PLAYBOOK.md` pillars, hooks, scripts, honesty · `VOICE.md` voice and effects · `README.md` commands, posting, footage ·
`AUTOPOST-SETUP.md` one-time account set-up · `series/` recurring skits · `cinematic/` AI films · `lowpoly/` low-poly
images · `ads/` one-off ads
