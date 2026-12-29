---
description: Plan, write, voice and render next week's 5sFindr social posts into content/<YYYY-Www>/ with an unapproved publish queue (Zoran approves in chat; never posts by itself)
argument-hint: "[YYYY-Www] [focus or notes, e.g. 'push Southern Suburbs, organiser spotlight from Thabo'] | approve YYYY-Www [except 05, 07 on TikTok]"
---

# /content-week: the 5sFindr weekly content batch

**You draft, voice, render and queue. You never post, DM, comment or create accounts, and you only approve a week when
Zoran says so in chat.**

Arguments: `$ARGUMENTS`. If no week is given, use the next ISO week
(`python3 -c "import datetime as d; t=d.date.today()+d.timedelta(7); print('%d-W%02d'%t.isocalendar()[:2])"`).

1. Read `content/CONTEXT.md` (file locations and guardrails apply to every stage).
2. Arguments start with `approve`: do only `content/stages/05_approve/CONTEXT.md`.
3. Otherwise run these in order. Open each contract when you reach it, and load only the inputs it lists:
   `content/stages/01_plan/CONTEXT.md` → `02_write` → `03_voice-render` → `04_queue-review`. Then stop for Zoran.

If the week folder already has files, start at the first stage whose output is missing.
