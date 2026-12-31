# 5sFindr — Session Handoff

> Current state and the next session only. Each finished session gets one file in `docs/log/`; update this page to match.

## What it is
Next.js 14 PWA (Supabase + Paystack ZAR) for finding and filling 5-a-side games in Cape Town, social-first
(travellers, newcomers, making friends). Live on Vercel (`5s-findr`) with Supabase project `5sFindr`
(`ujhbbwptsaefpzangvwa`). All product decisions are in **`PRODUCT-BRIEF.md`**.

## Current state (2026-12-31)
- **App open** since 21 Dec 2026. S1–S6 are built and merged. After that: tournaments (PR #32), clearer home and feed
  (#34–36), passwords (#37).
- **S7 (launch kit) is built, not live:** branch `claude/s7-launch-kit-00df81`, migration 0035 not applied, both email
  switches off. Steps left for Zoran: `docs/log/2026-12-31-s7-launch-kit.md`.
- **Live check** (`https://5sfindr.com/api/health`, 31 Dec): database OK, guest join on, **Google sign-in off**.
- **Content:** W53 and W01 are approved on the `content-queue` branch, but only the low-poly Instagram reels are set to
  post. The Regulars and aerial posts are excluded. `content/CONTEXT.md` says how to read a week's status.
- **Zoran is offline from 2027-01-01.** The fail-safes are in `docs/log/2026-12-15-offline-failsafes.md`.
- One-time setup steps are listed per session under "Zoran, for …" in `docs/log/`. Not all are confirmed done; check there.

## Next session → put S7 live
Once Zoran OKs it: merge, apply 0035, check the set-up list in the S7 log, turn on a switch in `/admin`, then watch the
first batch (at most 25). Outreach to organisers (GROWTH-STRATEGY.md §12) runs alongside. Content: C5 cinematic edit with
Zoran's 6 clips (see `content/cinematic/c5-alone-to-crew/`). Its exports still show the old AI chip, so re-render before
posting.

## Automation: what runs nightly (since 2026-11-15)
- **06:00 daily: scheduled task `5sfindr-waitlist-digest`** (Claude app → sidebar → Scheduled). It runs one read-only
  SELECT on Supabase `waitlist` and saves a Gmail **draft** in Zoran's personal Gmail, To: 5sfindr@gmail.com. It never
  sends anything and never contacts anyone on the list. The draft holds counts, area unlock progress (50 players per
  launch area), source/utm, referrals (first names only) and one content hook. It excludes the founder's test rows
  (seq 7, 14, 15). It runs only while the Claude app is open, otherwise at the next launch.
  **To turn it off:** Scheduled → "5sFindr waitlist digest (06:00 draft)" → toggle off, or delete it. The prompt lives in
  `~/.claude/scheduled-tasks/5sfindr-waitlist-digest/SKILL.md`. Weekly games aren't counted yet; add them when S4 has games.
- **Hourly 09:05–18:05, once 0035 is applied: pg_cron `launch-emails`.** Does nothing while both switches are off (the
  default). **To turn it off:** `/admin` → Launch emails.

## Working style
- The user starts a fresh session every couple of prompts. Keep this file current; don't re-derive context.
- Plan before acting; ask clarifying questions when a decision is genuinely the user's.
- The ECC plugin is installed. Its GateGuard hook asks for "facts" before the first Bash/Write of a session — just answer and retry.

## Log
Newest last. Name a new file `YYYY-MM-DD-slug.md`.

- [Status (2026-10-11)](docs/log/2026-10-11-status.md)
- [Update 2026-10-24 — waitlist shipped (part of S3)](docs/log/2026-10-24-waitlist.md)
- [Update 2026-11-01 — readiness check before social posting](docs/log/2026-11-01-readiness-check.md)
- [Update 2026-11-02 — pre-launch fixes live (PRs #6 + #7 merged)](docs/log/2026-11-02-prelaunch-fixes.md)
- [Update 2026-11-14: strategy reset (no code changed)](docs/log/2026-11-14-strategy-reset.md)
- [Update 2026-11-15: battlecards + session order](docs/log/2026-11-15-battlecards.md)
- [Update 2026-11-15 (later): content engine built (nothing posted, nothing committed)](docs/log/2026-11-15-content-engine.md)
- [Update 2026-11-16: content engine goes hands-off (AI voice + auto-publish; nothing live yet)](docs/log/2026-11-16-content-hands-off.md)
- [Update 2026-11-23: S1 essentials + S2 built (one PR, branch `claude/strange-ishizaka-c4807c`)](docs/log/2026-11-23-s1-s2.md)
- [Update 2026-11-24: S3 built (organiser soft launch), branch `claude/s3-organiser-launch`](docs/log/2026-11-24-s3.md)
- [Update 2026-11-24: S4 built (no-show tools), branch `claude/s4-no-show-tools-9b84f6`](docs/log/2026-11-24-s4.md)
- [Update 2026-11-25: S5 built (unlock mechanics + landing), branch `claude/gifted-wozniak-3af1a7`](docs/log/2026-11-25-s5.md)
- [Update 2026-11-25: S6 part 1 built (social stickiness boxes 1–3), branch `claude/s6-social-stickiness-8083fc`](docs/log/2026-11-25-s6-part1.md)
- [Update 2026-11-28: S6 part 2 built (The Drop + Sessions), branch `claude/s6-part2-drop-sessions`](docs/log/2026-11-28-s6-part2.md)
- [Update 2026-12-15: offline fail-safes (Zoran offline from 2027-01-01), branch `fix/offline-failsafes`](docs/log/2026-12-15-offline-failsafes.md)
- [Update 2026-12-29: ICM structure + AI label rule (PRs #40, #41)](docs/log/2026-12-29-structure-ai-label.md)
- [Update 2026-12-31: S7 built (launch kit), not live yet, branch `claude/s7-launch-kit-00df81`](docs/log/2026-12-31-s7-launch-kit.md)
