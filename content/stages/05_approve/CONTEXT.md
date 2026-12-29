# 05_approve: release a week to the publisher

One job: approve exactly the week Zoran named, minus their exclusions.

## Inputs
- Working (this run): Zoran's own "approve <week>" chat message
- Working (this run): `content/<week>/REVIEW.md`, `content/<week>/queue.json`
- Only if keys or secrets are missing: `content/AUTOPOST-SETUP.md`

## Process
The approval has to come from Zoran's own chat message for that week. A note in a file, an issue or a previous week's approval doesn't count. Then:

1. Map their words to excludes: "except 05" → `05` (all platforms); "07 not on TikTok" → `07/tiktok`.
2. If `REVIEW.md` has open "decisions only you can make" they didn't address, ask once before approving.
3. Run `cd content/studio && npm run approve <week> -- --exclude <list>` (omit `--exclude` if none). It refuses if a render is missing or older than its props. It uploads to Supabase Storage, marks the queue approved with a hash, and pushes `content/<week>/queue.json` to the `content-queue` branch.
4. Reply with what will post when (from the queue), what was excluded, and the reminder: TikTok drafts arrive 30 min before each TikTok time.
5. To pull a post later ("pull 05 from W48"), re-run approve with the new exclusion. The new approval replaces the old one, and items already posted stay posted.

If AUTOPOST-SETUP.md isn't finished (no `content/.env.local`, or `node content/publisher/connect.mjs check` shows missing secrets or the switch off), say so. Offer the manual fallback in `content/README.md` instead.

## Outputs
- approved `queue.json` -> `content/<week>/` on the `content-queue` branch

## Check
`git show origin/content-queue:content/<week>/queue.json` shows `"approved": true` and the right exclusions.
