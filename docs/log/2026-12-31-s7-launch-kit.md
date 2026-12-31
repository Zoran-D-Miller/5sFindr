# Update 2026-12-31: S7 built (launch kit), branch `claude/s7-launch-kit-00df81`
**Not live:** not merged, not migrated, no email sent. Both send switches start OFF.

- **Claim your profile:** `/api/cron/launch` emails opted-in waitlist people a private link (30 days, works once, only its
  hash is stored). `/claim` shows their waitlist details; one tap creates the account, fills in the profile and logs them
  in. No Google, password or second email. Someone who already has an account isn't emailed.
- **Who gets it:** `consent_email` only, once each, never the test rows (`waitlist.is_test` = seq 7, 14, 15). WhatsApp-only
  opt-ins get nothing: there is no free way to message them.
- **Limits:** 25 of each kind an hour, 09:05–18:05 SAST, 50 a day in total. Resend's free plan allows 100 a day and 3,000 a
  month for the whole app, so "Still coming?" emails keep half. If Resend refuses (quota, key, domain), people go back in
  the queue; if the result is unclear they stay marked, so nobody gets it twice.
- **Unsubscribe:** a page with a button, plus the inbox's one-click button. Joining again with the box ticked opts back in.
- **Area unlock news:** the target is still 50 players + 3 weekly games (`computeAreaBoard`). With the switch on, the first
  time an area hits it is saved in `area_unlocks`, a feed banner shows, and opted-in people in that area get one email. It
  is a milestone, not a gate: the feed is already open to all.
- **WhatsApp community link:** one home, `src/lib/community.ts` (the current group). `WHATSAPP_COMMUNITY_URL` replaces it;
  `off` hides it everywhere. Now on the feed for members too.
- **`/admin` → Launch emails:** switches, counts and previews of both emails.
- **Public counts:** the board no longer counts the 3 test rows, so an area can drop by up to 3.
- **Privacy page:** now lists Resend (it was missing) and how to unsubscribe. Zoran to read the wording.

## Checked
- `tsc`, `npm test` (15), `npm run build`, `supabase/tests/run-local.sh` (new `launch_kit_test.sql`): all pass.
- The built app against a fake Supabase and fake Resend: claim, reused link, unsubscribe, banner, switches, previews, and
  the send route with switches off, quota refused, server error, one bad address, and 49 vs 50 players.
- **Not tested:** real Supabase login, a real Resend send, and the pg_cron → Vault → Vercel call. Watch the first batch.

## Zoran, for S7
1. OK the merge (merging deploys).
2. OK migration `0035_launch_kit.sql` on prod. Safe before or after the deploy.
3. Confirm the S4 set-up is done: Resend domain verified; Vercel has `RESEND_API_KEY`, `CHECKINS_CRON_SECRET` and
   `ADMIN_EMAILS`; Supabase Vault has `checkins_cron_secret`.
4. `/admin` → Launch emails: read both previews, then turn on what you want. Off = nothing sends.

**To stop all sending:** turn both switches off in `/admin`, or run in Supabase
`update public.app_config set claim_emails_on = false, area_news_on = false;`
