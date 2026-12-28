# Update 2026-11-01 — readiness check before social posting
- Live: 5sfindr.com on Vercel (DNS in Vercel), waitlist hardened (PR #5, migrations 0023 + 0024), no runtime errors
  in 7 days. Waitlist = 1 row (a test entry), so 0 real signups. `utm_source` is saved as `source`.
- Not ready for traffic yet: `/privacy` is 404 (PR #6 open, unmerged); no pre-launch gate, so `/feed`, `/leaderboard`,
  `/signup` and `/login` are public; `/feed` shows 10 upcoming seed-bot games (`seed-lifecycle` still runs nightly);
  no `og:image`, and the meta description still says "Tinder meets Strava"; Umami env var not set in Vercel;
  landing copy says "Every 5-a-side in Cape Town".
- All 30 bots have uploaded photos. `brag-output/brag-plan.md` says the seed photos are real people; not yet confirmed
  they're the same files.
- No signup has been logged since 0024, so test one real signup from a phone.
- PRs #1, #2, #3 are applied to prod but unmerged, so main is missing migrations 0019–0021.
