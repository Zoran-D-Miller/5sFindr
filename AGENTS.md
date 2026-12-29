# 5sFindr: where things live and how to work with Zoran

Free 5-a-side organiser tool + player finder for Cape Town. One repo, two jobs: the **app** and the **weekly content pipeline**.

## How to work with Zoran

Applies to every prompt in this project unless Zoran says otherwise:

"We are approaching our weekly limit, token usage needs to be more efficient. Do not give me a verbose output, state simply what has been done, what needs to be done and the exact next steps. use /caveman:caveman Wherever and whenever needed, add detail only when completely necessary. Let's get as much done as possible with the tokens we have, we need to move fast, with more efficiency and accuracy."

In practice: terse caveman-style replies (the `caveman:caveman` skill). Report only what was done, what's left and the exact next steps. No recaps of things Zoran already knows.

## Route by task

| Task | Read | Then stop at |
|---|---|---|
| Build or fix the app | [src/CONTEXT.md](src/CONTEXT.md) | its check |
| Next planned session, what's live | [LAUNCH-HANDOFF.md](LAUNCH-HANDOFF.md) | the next session it names |
| Make a content week | `/content-week`, or [content/CONTEXT.md](content/CONTEXT.md) | REVIEW.md, for Zoran |
| "approve <week>" from Zoran | [05_approve](content/stages/05_approve/CONTEXT.md) | queue pushed |
| Content status | [content/CONTEXT.md](content/CONTEXT.md), "Status" | report what exists |

## Where things live

| Path | What it holds |
|---|---|
| `src/`, `supabase/`, `public/`, `tests/` | the app |
| `content/` | content pipeline: `stages/` (steps), `<YYYY-Www>/` (runs), `studio/` + `publisher/` (code) |
| `PRODUCT-BRIEF.md` | locked decisions and build plan |
| `GROWTH-STRATEGY.md` | research and reasoning; open only the § you need |
| `docs/log/` | one file per finished session; history, not current state |
| `README.md` | install and run the app locally |
| `DEPLOY.md` | first-time hosting set-up (June 2026) |
| `assets/brand/`, `scripts/` | brand files, icon generator |
| `_tools/links.py` | `python3 -I _tools/links.py` checks doc links and contract inputs |
| `_archive/` | local only, git-ignored |

## Rules

- Every 5sFindr file stays inside this folder: worktrees in `.claude/named-worktrees/`, logs in `.claude/logs/`.
- Don't move `content/<week>/`, `content/publisher/` or `content/studio/`: the GitHub Action, the scripts and the
  `content-queue` branch hardcode those paths.
- One home per fact: link to it, don't copy it.
