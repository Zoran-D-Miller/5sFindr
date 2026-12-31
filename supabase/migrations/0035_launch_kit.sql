-- ════════════════════════════════════════════════════════════════════════
--  S7: launch kit (PRODUCT-BRIEF.md).
--
--  1. "Claim your profile" emails to waitlist people who ticked "Email me".
--     Each gets one personal link (stored hashed, works once, 30 days).
--  2. Area unlock announcements: the first time a launch area reaches the
--     UNLOCK threshold (src/lib/areas.ts) it's recorded here, shown in the
--     app, and emailed once to opted-in waitlist people who ticked that area.
--  3. Unsubscribe: one token per waitlist row, good for both emails.
--
--  NOTHING SENDS until a switch in app_config is turned on (both default OFF;
--  /admin has the buttons). Turning one off stops it at the next run.
--
--  Resend's free plan allows 100 emails per UTC day for the whole app, so
--  launch emails stop at 50 a day and leave the rest for "Still coming?",
--  regulars and Drop emails.
--
--  Safe to apply before or after the app deploy.
-- ════════════════════════════════════════════════════════════════════════

-- ── 1. Switches and columns ──────────────────────────────────────────────
alter table public.app_config
  add column if not exists claim_emails_on boolean not null default false,
  add column if not exists area_news_on    boolean not null default false;

alter table public.waitlist
  add column if not exists is_test               boolean not null default false,
  add column if not exists unsub_token           uuid not null default gen_random_uuid(),
  add column if not exists email_unsubscribed_at timestamptz,
  add column if not exists claim_email_at        timestamptz,
  add column if not exists claim_token_hash      text,
  add column if not exists claimed_at            timestamptz;

create unique index if not exists waitlist_unsub_token_key on public.waitlist (unsub_token);
create unique index if not exists waitlist_claim_token_key on public.waitlist (claim_token_hash);

-- The founder's own test signups. Same list as TEST_WAITLIST_SEQS in
-- src/lib/areas.ts (which keeps them out of the area counts).
update public.waitlist set is_test = true where seq in (7, 14, 15);

create table if not exists public.area_unlocks (
  area         text primary key check (area in ('city_bowl', 'southern', 'northern')),
  unlocked_at  timestamptz not null default now(),
  players      int not null,
  weekly_games int not null
);
alter table public.area_unlocks enable row level security;
revoke all on public.area_unlocks from public, anon, authenticated;
grant select on public.area_unlocks to anon, authenticated;
grant select, insert on public.area_unlocks to service_role;
drop policy if exists "area unlocks are public" on public.area_unlocks;
create policy "area unlocks are public" on public.area_unlocks for select using (true);

create table if not exists public.area_unlock_emails (
  waitlist_id uuid not null references public.waitlist (id) on delete cascade,
  area        text not null references public.area_unlocks (area) on delete cascade,
  sent_at     timestamptz not null default now(),
  primary key (waitlist_id, area)
);
alter table public.area_unlock_emails enable row level security;
revoke all on public.area_unlock_emails from public, anon, authenticated;
grant select, insert, delete on public.area_unlock_emails to service_role;

-- ── 2. Who is due ────────────────────────────────────────────────────────
-- What's left of today's 50 (UTC day, like Resend's quota).
create or replace function private.launch_emails_left()
returns int language sql stable security definer set search_path = public as $$
  select greatest(0, 50
    - (select count(*) from public.waitlist
        where claim_email_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc')
    - (select count(*) from public.area_unlock_emails
        where sent_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc'))::int;
$$;

-- Opted in, not a test row, never emailed a claim link, no account yet.
create or replace function private.claim_email_due()
returns setof uuid language sql stable security definer set search_path = public as $$
  select w.id from public.waitlist w
   where w.consent_email and not w.is_test
     and w.claim_email_at is null and w.claimed_at is null
     and not exists (select 1 from auth.users u where lower(u.email) = w.email)
   order by w.seq;
$$;

-- Opted in, ticked the area, on the list before it unlocked, not told yet.
-- Only within 14 days of the unlock: later it isn't news.
create or replace function private.area_email_due()
returns table (waitlist_id uuid, area text) language sql stable security definer set search_path = public as $$
  select w.id, u.area
    from public.area_unlocks u
    join public.waitlist w
      on w.consent_email and not w.is_test and w.created_at <= u.unlocked_at
     and exists (select 1 from unnest(w.neighbourhoods) n where public.area_for(n) = u.area)
   where u.unlocked_at > now() - interval '14 days'
     and not exists (select 1 from public.area_unlock_emails e where e.waitlist_id = w.id and e.area = u.area)
   order by u.unlocked_at, w.seq;
$$;

-- ── 3. Claim a batch (marked BEFORE sending, so nobody is emailed twice) ──
create or replace function public.claim_profile_emails(p_limit int default 25)
returns table (id uuid, email text, name text, founding_number int, claim_token text, unsub_token uuid)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  r record;
  v_token text;
begin
  if not coalesce((select c.claim_emails_on from public.app_config c where c.id), false) then return; end if;
  -- One sender at a time, so two runs can't both spend the same daily quota.
  perform pg_advisory_xact_lock(hashtextextended('launch_emails', 0));
  for r in
    select d.id from private.claim_email_due() as d(id)
     limit least(greatest(p_limit, 0), private.launch_emails_left())
  loop
    -- 244 random bits; only the hash is stored.
    v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    return query
      update public.waitlist w
         set claim_email_at = now(),
             claim_token_hash = encode(sha256(convert_to(v_token, 'UTF8')), 'hex')
       where w.id = r.id and w.consent_email and w.claim_email_at is null
      returning w.id, w.email, w.name, w.founding_number, v_token, w.unsub_token;
  end loop;
end;
$$;

create or replace function public.claim_area_unlock_emails(p_limit int default 25)
returns table (id uuid, area text, email text, name text, players int, weekly_games int, unsub_token uuid)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not coalesce((select c.area_news_on from public.app_config c where c.id), false) then return; end if;
  perform pg_advisory_xact_lock(hashtextextended('launch_emails', 0));
  return query
    with marked as (
      insert into public.area_unlock_emails as e (waitlist_id, area)
      select d.waitlist_id, d.area from private.area_email_due() d
       limit least(greatest(p_limit, 0), private.launch_emails_left())
      on conflict do nothing
      returning e.waitlist_id, e.area
    )
    select w.id, u.area, w.email, w.name, u.players, u.weekly_games, w.unsub_token
      from marked m
      join public.waitlist w     on w.id = m.waitlist_id
      join public.area_unlocks u on u.area = m.area;
end;
$$;

-- ── 4. Unsubscribe ───────────────────────────────────────────────────────
-- True when the token exists (also when already unsubscribed). Signing up
-- again with the box ticked is a fresh opt-in and turns emails back on.
create or replace function public.unsubscribe_waitlist(p_token uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.waitlist
     set email_unsubscribed_at = case when consent_email then now() else email_unsubscribed_at end,
         consent_email = false,
         updated_at = now()
   where unsub_token = p_token;
  return found;
end;
$$;

-- ── 5. Numbers for /admin ────────────────────────────────────────────────
create or replace function public.launch_email_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'claim_on',     c.claim_emails_on,
    'area_on',      c.area_news_on,
    'left_today',   private.launch_emails_left(),
    'claim_due',    (select count(*) from private.claim_email_due()),
    'claim_sent',   (select count(*) from public.waitlist where claim_email_at is not null),
    'claimed',      (select count(*) from public.waitlist where claimed_at is not null),
    'unsubscribed', (select count(*) from public.waitlist where email_unsubscribed_at is not null and not consent_email),
    'area_due',     (select count(*) from private.area_email_due()),
    'area_sent',    (select count(*) from public.area_unlock_emails),
    'unlocked',     (select coalesce(jsonb_agg(area order by unlocked_at), '[]'::jsonb) from public.area_unlocks))
  from public.app_config c where c.id;
$$;

-- ── 6. Hourly tick, 09:05–18:05 in Cape Town ─────────────────────────────
-- Uses the same Vault secret as the check-in emails: no new setup.
create or replace function private.launch_tick()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_secret text;
  v_claim  boolean;
  v_area   boolean;
begin
  select claim_emails_on, area_news_on into v_claim, v_area from public.app_config where id;
  -- With area news on, the app also has to look for newly unlocked areas.
  if not coalesce(v_area, false)
     and not (coalesce(v_claim, false) and exists (select 1 from private.claim_email_due())) then return; end if;

  begin
    select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'checkins_cron_secret';
  exception when others then
    v_secret := null;  -- no Vault (local tests)
  end;
  if v_secret is null or v_secret = '' then
    raise log 'launch-emails: no checkins_cron_secret in Vault, emails not sent';
    return;
  end if;

  begin
    perform net.http_post(
      url     := 'https://5sfindr.com/api/cron/launch',
      headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
      body    := '{}'::jsonb
    );
  exception when others then
    raise warning 'launch-emails: ping failed: %', sqlerrm;
  end;
end;
$$;

-- ── 7. Grants (0019 style) ───────────────────────────────────────────────
revoke execute on function private.launch_emails_left()           from public, anon, authenticated;
revoke execute on function private.claim_email_due()              from public, anon, authenticated;
revoke execute on function private.area_email_due()               from public, anon, authenticated;
revoke execute on function private.launch_tick()                  from public, anon, authenticated;
revoke execute on function public.claim_profile_emails(int)       from public, anon, authenticated;
revoke execute on function public.claim_area_unlock_emails(int)   from public, anon, authenticated;
revoke execute on function public.unsubscribe_waitlist(uuid)      from public, anon, authenticated;
revoke execute on function public.launch_email_stats()            from public, anon, authenticated;
grant  execute on function public.claim_profile_emails(int)       to service_role;
grant  execute on function public.claim_area_unlock_emails(int)   to service_role;
grant  execute on function public.unsubscribe_waitlist(uuid)      to service_role;
grant  execute on function public.launch_email_stats()            to service_role;

-- ── 8. Schedule (skipped where pg_cron isn't installed, e.g. local tests) ─
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'launch-emails') then
      perform cron.unschedule('launch-emails');
    end if;
    perform cron.schedule('launch-emails', '5 7-16 * * *', 'select private.launch_tick()');
  else
    raise notice 'pg_cron not available — launch-emails not scheduled.';
  end if;
end $$;
