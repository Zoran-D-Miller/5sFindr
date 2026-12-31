# Update 2026-12-29: ICM structure + AI label rule (PRs #40, #41 merged)
- **Structure (#40):** `AGENTS.md` routes by task, `src/CONTEXT.md` and `content/CONTEXT.md` hold the working rules, and
  the content pipeline is split into `content/stages/01–05`. The old handoff became this log folder. No app code changed.
- **AI disclosure (#41, Zoran's rule):** never on screen, always in the description. `npm run queue` adds the caption line;
  platform AI flags stay on (`content/VOICE.md`, "The AI label"). The chip is gone from the cinematic template.
- **Stale rules fixed (#41):** players can join, `swiss-*` sound cues, no trending audio on TikTok.
- **`_tools/links.py`** skips `node_modules` and worktrees up front (over 2 min → 0.5 s).
- Checked: studio `tsc`, links, queue captions on copies of W48 and W53, live health after deploy.
- **Not tested:** the new stage files on a real content week. Read `REVIEW.md` closely the first time.
- **Open:** the exported C5 films still show the old AI chip; re-render before posting them again.
