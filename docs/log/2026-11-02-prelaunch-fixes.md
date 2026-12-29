# Update 2026-11-02 — pre-launch fixes live (PRs #6 + #7 merged)
- Live: pre-launch gate (`src/lib/flags.ts`, on unless `PRELAUNCH=false`), `public/og.png` + new metadata, landing copy,
  pinch-zoom allowed, `/privacy`. Umami is sending visits (ID set in Vercel, production only).
- Before posting: do a real signup on a phone, including the WhatsApp group link.
- With the gate on, new organizers can't create accounts (`/signup` redirects). Solve before organizer early access.
- 2026-11-09: seed bots removed from prod with `supabase/seed_remove.sql` (user approved). Left: 3 accounts (the user's),
  1 match, 6 venues, 144 ledger rows (user_id nulled), cron `settle-due-matches` only. Waitlist = 3 rows, all the user's tests.
- Still to do by hand: delete `seed-1.jpg` … `seed-30.jpg` from the Supabase `avatars` bucket (dashboard → Storage).
  Filming needs a separate demo project, seeded from `supabase/seed.sql`.
