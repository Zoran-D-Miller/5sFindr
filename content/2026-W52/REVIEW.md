# 2026-W52 · review

## Decisions only you can make
1. **Guest join must work before you approve.** Every post says "players tap I'm in, no app". Today Supabase anonymous sign-ins are OFF. Either switch them on (Supabase → Auth → Sign In / Providers → Anonymous) or merge PR #26 (email fallback) first. Check: `curl https://5sfindr.com/api/health` shows `"guestJoin":true`.
2. **Aerial clips show your real game.** Players are tiny from above, but tell the group before it posts. Say "approve 2026-W52 except 02, 04" to skip the aerial posts.
3. **The Regulars are AI characters** (Canva stills, Kokoro voices). Disclosed in every caption + AI voice chip. OK?
4. **TikTok needs you.** TikTok items go to your TikTok inbox as drafts; you tap Post. Offline → TikTok won't post; IG + FB post by themselves.

## Per post
| Post | Truth | Hook | One CTA | Voice | Music |
|---|---|---|---|---|---|
| 01-christmas-eve-game | ✓ (claims need guest join on) | ✓ | ✓ /organise | listen once | none |
| 02-boxing-day-walk-it-off | ✓ (claims need guest join on) | ✓ | ✓ /organise | listen once | none |
| 03-who-brought-the-ball | ✓ (claims need guest join on) | ✓ | ✓ /organise | listen once | none |
| 04-the-drone-saw-everything | ✓ (claims need guest join on) | ✓ | ✓ /organise | listen once | none |
| 05-new-years-resolutions | ✓ (claims need guest join on) | ✓ | ✓ /organise | listen once | none |

Renders: `content/2026-W52/posts/*/*.mp4`.

When you're happy, say `approve 2026-W52` (or `approve 2026-W52 except 02, 04`).
