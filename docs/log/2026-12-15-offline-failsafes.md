# Update 2026-12-15: offline fail-safes (Zoran offline from 2027-01-01), branch `fix/offline-failsafes`
- **Sign-in methods are detected live** (`src/lib/authSettings.ts`, reads Supabase `/auth/v1/settings`, 5 min cache).
  Google buttons only show when Google is on in Supabase. No redeploy is needed when a provider is switched on.
- **Guest join fallback**: if anonymous sign-ins are off, or a guest join fails on the day, "I'm in" offers an email
  link instead (`intent=join` in `sendMagicLink`; new accounts are allowed on that path under PRELAUNCH). A member who
  joins that way fills in name + WhatsApp once (`guestJoin` now saves details for any signed-in user).
- **Keepalive**: `.github/workflows/keepalive.yml` calls `GET /api/health` daily (06:17 SAST). That hits Supabase, so the
  free project doesn't pause after 7 quiet days. A failed run emails the repo owner.
- Still Zoran's (dashboard, ~10 min): Supabase Auth → enable **Anonymous sign-ins**; Google OAuth client + enable
  Google; Resend domain + Supabase SMTP (the default SMTP sends only a few emails an hour, which also limits the email
  fallback). Check: `curl https://5sfindr.com/api/health` should show `"guestJoin":true,"google":true`.
