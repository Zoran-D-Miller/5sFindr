# src: build and change the app

One job: change the live PWA (Next.js 14 + Supabase, on Vercel) without breaking it.

## Inputs
- Working: the task, plus the files it touches
- Reference (every run): `PRODUCT-BRIEF.md`, "Locked decisions" and "Keep vs hide"
- Reference (every run): `src/lib/flags.ts` (what is hidden, and the pre-launch gate)
- Only for database work: `supabase/migrations/` (the newest few) and `supabase/tests/economy_test.sql`

Do NOT load: `content/`, `GROWTH-STRATEGY.md`, or all of `docs/log/`. Open the one log file for the feature you're changing.

## Process
1. Work on a branch. Merging to `main` deploys to 5sfindr.com.
2. Database change: add the next numbered file in `supabase/migrations/`. Never edit an applied one. Add a test scenario.
   Apply it to prod only with Zoran's OK.
3. Launch areas are mapped twice, in `src/lib/areas.ts` and SQL `public.area_for`. Change both.
4. When a session is finished, add `docs/log/YYYY-MM-DD-slug.md` and update `LAUNCH-HANDOFF.md`.

## Outputs
- Code in `src/`, migrations in `supabase/migrations/`, a PR when Zoran asks

## Check
All pass: `npx tsc --noEmit`, `npm test`, `npm run build`. Database work also needs `./supabase/tests/run-local.sh` (local Postgres 15).
