# 5sFindr: install and run the app

Free 5-a-side organiser tool + player finder for Cape Town. Live at 5sfindr.com.

- Working on it (person or agent)? Start at [AGENTS.md](AGENTS.md).
- What it is and what's decided: [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md). Premium, R20 tokens and GPS check-in are still in
  the code but hidden behind `src/lib/flags.ts`.

## Stack
Next.js 14 (App Router) + next-pwa, Supabase (Postgres, Auth, Realtime, Storage), Paystack (ZAR, hidden), Tailwind, Vercel.

## Getting started
```bash
npm install
supabase start               # Docker required
supabase db reset            # runs supabase/migrations/ + supabase/seed.sql
cp .env.example .env         # fill in the keys
npm run dev                  # http://localhost:3000
```

The PWA service worker is off in dev and on in `next build`.

## Tests
Listed in [src/CONTEXT.md](src/CONTEXT.md), "Check".
