-- ════════════════════════════════════════════════════════════════════════
--  S6 part 2 — The Drop + Sessions (PRODUCT-BRIEF.md, GROWTH-STRATEGY.md §6a).
--  Decisions (Zoran, 2026-11-28):
--
--  1. The Drop: an organiser can hold a game for the weekly Drop (one time
--     for the whole city, app_config.drop_dow / drop_time, default Wed 19:00
--     Cape Town). Until then the game's link shows a countdown and nobody
--     can join (NOT_DROPPED). At drop time the 10-min cron (0029) announces
--     it: an email to people who tapped "Email me when it drops" on that game
--     and to signed-in people with Drop alerts on whose home area matches.
--     The waitlist is NOT emailed here (it never opted in to Drop alerts).
--     The organiser can release early; nobody can add or move a drop later.
--  2. Area Captains, earned automatically: run a weekly game (3+ completed
--     games in one weekly series, each with 4+ players ticked, the last in
--     the past 60 days) → Captain of that game's area. No manual step.
--  3. Sessions: a Captain posts one secret-location game a month in their
--     area (create_session). The venue is stored privately and shown to the
--     people on the list from 24h before kickoff (to the Captain always).
--     Until 48h before kickoff only players who've earned it can claim a
--     spot (3 games played, or brought a new player who has played); after
--     that, any spots left are open to everyone with the link.
--
--  Area mapping: public.area_for() mirrors src/lib/areas.ts. Keep in sync.
-- ════════════════════════════════════════════════════════════════════════

-- ── 0. Areas (same keywords as src/lib/areas.ts) ─────────────────────────
create or replace function public.area_for(p text)
returns text language sql immutable set search_path = public as $$
  select case
    when n = '' then 'other'
    when n ~ '(city bowl|green point|sea point|woodstock|observatory|gardens|tamboerskloof|vredehoek|camps bay|clifton|bantry bay|fresnaye|mouille point|de waterkant|cbd|foreshore)'
      then 'city_bowl'
    when n ~ '(rondebosch|newlands|claremont|kenilworth|wynberg|southern suburbs|rosebank|mowbray|plumstead|constantia|bergvliet|tokai|harfield)'
      then 'southern'
    when n ~ '(century city|milnerton|bellville|northern suburbs|montague|durbanville|table view|parow|goodwood|edgemead|bothasig|brackenfell|kraaifontein)'
      then 'northern'
    else 'other'
  end
  from (select lower(coalesce(p, '')) as n) s;
$$;

-- ── 1. The Drop: schedule ────────────────────────────────────────────────
alter table public.app_config add column if not exists drop_dow  int  not null default 3
  constraint app_config_drop_dow_check check (drop_dow between 0 and 6);       -- 0 = Sunday … 3 = Wednesday
alter table public.app_config add column if not exists drop_time time not null default '19:00';

-- The latest Drop at least 2h before kickoff, or null if that's already past.
create or replace function public.drop_slot_before(p_kickoff timestamptz)
returns timestamptz language plpgsql stable security definer set search_path = public as $$
declare
  v_dow   int;
  v_time  time;
  v_local timestamp;
  v_slot  timestamp;
  v_res   timestamptz;
begin
  if p_kickoff is null then return null; end if;
  select drop_dow, drop_time into v_dow, v_time from public.app_config where id;
  v_local := (p_kickoff - interval '2 hours') at time zone 'Africa/Johannesburg';
  v_slot  := date_trunc('day', v_local)
             - make_interval(days => ((extract(dow from v_local)::int - v_dow + 7) % 7))
             + v_time;
  if v_slot > v_local then v_slot := v_slot - interval '7 days'; end if;
  v_res := v_slot at time zone 'Africa/Johannesburg';
  if v_res <= now() then return null; end if;
  return v_res;
end;
$$;

-- For the app: {dow, time, next} (next = the coming Drop).
create or replace function public.drop_schedule()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_dow   int;
  v_time  time;
  v_local timestamp := now() at time zone 'Africa/Johannesburg';
  v_slot  timestamp;
begin
  select drop_dow, drop_time into v_dow, v_time from public.app_config where id;
  v_slot := date_trunc('day', v_local)
            + make_interval(days => ((v_dow - extract(dow from v_local)::int + 7) % 7))
            + v_time;
  if v_slot <= v_local then v_slot := v_slot + interval '7 days'; end if;
  return jsonb_build_object('dow', v_dow, 'time', to_char(v_time, 'HH24:MI'),
                            'next', v_slot at time zone 'Africa/Johannesburg');
end;
$$;

-- ── 2. Columns ───────────────────────────────────────────────────────────
alter table public.matches add column if not exists drop_at           timestamptz;
alter table public.matches add column if not exists drop_announced_at timestamptz;
alter table public.matches add column if not exists kind text not null default 'game'
  constraint matches_kind_check check (kind in ('game', 'session'));
create index if not exists matches_drop_due_idx on public.matches (drop_at)
  where drop_at is not null and drop_announced_at is null;

-- Feed read model: 0031's columns, plus drop_at and kind.
create or replace view public.match_feed with (security_invoker = true) as
  select m.id, m.title, m.kickoff_at, m.ends_at, m.venue_type, m.join_mode, m.status,
         m.max_players, m.price_per_player_zar, m.organizer_id,
         l.name as location_name, l.neighborhood, l.type as location_type, l.latitude, l.longitude,
         coalesce(p.taken, 0) as spots_taken,
         m.skill_tag, m.group_tag, m.over_30,
         m.drop_at, m.kind
  from public.matches m
  join public.locations l on l.id = m.location_id
  left join (
    select match_id, count(*)::int as taken from public.match_players
    where status in ('accepted','attended') group by match_id
  ) p on p.match_id = m.id;
grant select on public.match_feed to anon, authenticated;

-- Guard (SECURITY INVOKER on purpose, so current_user is the caller):
-- clients can't post Sessions directly, can't mark drops announced, and can
-- only release a pending drop early, never add or move one after posting.
-- A drop_at on insert is snapped to the Drop before kickoff (or null).
create or replace function public.matches_drop_session_guard()
returns trigger language plpgsql set search_path = public as $$
declare
  v_client boolean := current_user in ('authenticated', 'anon');
begin
  if tg_op = 'INSERT' then
    if v_client then
      if new.kind <> 'game' then raise exception 'SESSIONS_VIA_RPC'; end if;
      new.drop_announced_at := null;
    end if;
    if new.drop_at is not null then new.drop_at := public.drop_slot_before(new.kickoff_at); end if;
  elsif v_client then
    new.kind := old.kind;
    new.drop_announced_at := old.drop_announced_at;
    if new.drop_at is distinct from old.drop_at then
      if old.drop_at is not null and old.drop_at > now() and (new.drop_at is null or new.drop_at <= now()) then
        new.drop_at := now();            -- released early; announced on the next cron run
      else
        new.drop_at := old.drop_at;
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists matches_drop_session_guard on public.matches;
create trigger matches_drop_session_guard
  before insert or update on public.matches
  for each row execute function public.matches_drop_session_guard();

-- ── 3. Area Captains + Session eligibility ───────────────────────────────
create or replace function public.captain_areas(p_uid uuid)
returns text[] language sql stable security definer set search_path = public as $$
  with weekly as (
    select m.series_id
      from public.matches m
     where m.organizer_id = p_uid and m.series_id is not null and m.status = 'completed'
       and (select count(*) from public.match_players mp
             where mp.match_id = m.id and mp.status = 'attended') >= 4
     group by m.series_id
    having count(*) >= 3 and max(m.kickoff_at) > now() - interval '60 days'
  )
  select coalesce(array_agg(distinct a.area order by a.area), '{}')
    from (select public.area_for(l.neighborhood) as area
            from weekly w
            join public.matches m2   on m2.series_id = w.series_id
            join public.locations l  on l.id = m2.location_id) a
   where a.area <> 'other';
$$;

create or replace function public.my_captain_areas()
returns text[] language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or public.is_guest() then '{}'::text[]
              else public.captain_areas(auth.uid()) end;
$$;

-- Earned a Session spot: 3 games played, or brought (invite link) a new
-- player who has played.
create or replace function public.session_eligibility(p_uid uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
           'games_played', coalesce(me.games_played, 0),
           'brought', (select count(*) from public.profiles b where b.referred_by_id = p_uid and b.games_played >= 1),
           'eligible', coalesce(me.games_played, 0) >= 3
                       or exists (select 1 from public.profiles b where b.referred_by_id = p_uid and b.games_played >= 1))
    from (select 1) one
    left join public.profiles me on me.id = p_uid;
$$;

create or replace function public.my_session_eligibility()
returns jsonb language sql stable security definer set search_path = public as $$
  select public.session_eligibility(auth.uid());
$$;

-- ── 4. Sessions ──────────────────────────────────────────────────────────
-- The real venue. Captain always; people on the list from 24h before kickoff.
create table if not exists public.session_details (
  match_id   uuid primary key references public.matches(id) on delete cascade,
  area       text not null check (area in ('city_bowl', 'southern', 'northern')),
  venue_name text not null check (char_length(venue_name) between 1 and 80),
  address    text check (char_length(address) <= 160),
  directions text check (char_length(directions) <= 300),
  created_at timestamptz not null default now()
);
alter table public.session_details enable row level security;
revoke all on public.session_details from public, anon, authenticated;
grant select on public.session_details to authenticated;
grant update (venue_name, address, directions) on public.session_details to authenticated;
drop policy if exists "session venue: captain or list after reveal" on public.session_details;
drop policy if exists "session venue: captain edits" on public.session_details;
create policy "session venue: captain or list after reveal" on public.session_details for select using (
  exists (
    select 1 from public.matches m
     where m.id = session_details.match_id
       and (m.organizer_id = auth.uid()
            or (now() >= m.kickoff_at - interval '24 hours'
                and exists (select 1 from public.match_players mp
                             where mp.match_id = m.id and mp.user_id = auth.uid()
                               and mp.status in ('accepted', 'attended'))))
  )
);
create policy "session venue: captain edits" on public.session_details for update
  using (exists (select 1 from public.matches m where m.id = session_details.match_id and m.organizer_id = auth.uid()))
  with check (exists (select 1 from public.matches m where m.id = session_details.match_id and m.organizer_id = auth.uid()));

create or replace function public.create_session(
  p_area text, p_kickoff timestamptz, p_duration int, p_max int, p_price int,
  p_venue text, p_address text, p_directions text, p_title text
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_venue text := trim(coalesce(p_venue, ''));
  v_price int  := greatest(0, least(coalesce(p_price, 0), 1000));
  v_dur   int  := greatest(30, least(coalesce(p_duration, 60), 180));
  v_max   int  := greatest(4, least(coalesce(p_max, 10), 22));
  v_label text;
  v_loc   uuid;
  v_match uuid;
begin
  if v_uid is null then raise exception 'NOT_AUTHED'; end if;
  if public.is_guest() then raise exception 'NOT_CAPTAIN'; end if;
  if p_area is null or p_area not in ('city_bowl', 'southern', 'northern') then raise exception 'BAD_AREA'; end if;
  if not (p_area = any(public.captain_areas(v_uid))) then raise exception 'NOT_CAPTAIN'; end if;
  if p_kickoff is null or p_kickoff < now() + interval '3 days' then raise exception 'TOO_SOON'; end if;
  if p_kickoff > now() + interval '60 days' then raise exception 'TOO_FAR_AHEAD'; end if;
  if length(v_venue) < 1 or length(v_venue) > 80 then raise exception 'BAD_VENUE'; end if;
  if exists (
    select 1 from public.matches
     where organizer_id = v_uid and kind = 'session' and status <> 'cancelled'
       and date_trunc('month', kickoff_at at time zone 'Africa/Johannesburg')
         = date_trunc('month', p_kickoff at time zone 'Africa/Johannesburg')
  ) then raise exception 'ONE_A_MONTH'; end if;

  v_label := case p_area when 'city_bowl' then 'City Bowl + Atlantic Seaboard'
                         when 'southern'  then 'Southern Suburbs'
                         else 'Northern Suburbs' end;

  -- A placeholder venue, so everything public (feed, link preview, share
  -- text, recap card) only ever says "Secret location · <area>".
  insert into public.locations (name, type, neighborhood, latitude, longitude, is_seeded, created_by_id)
  values ('Secret location',
          (case when v_price > 0 then 'official_court' else 'open_area' end)::venue_type,
          v_label, null, null, false, null)
  returning id into v_loc;

  insert into public.matches (organizer_id, location_id, title, venue_type, kickoff_at, duration_min, ends_at,
                              max_players, price_per_player_zar, join_mode, status, share_slug, kind)
  values (v_uid, v_loc, nullif(trim(coalesce(p_title, '')), ''),
          (case when v_price > 0 then 'official_court' else 'open_area' end)::venue_type,
          p_kickoff, v_dur, p_kickoff + make_interval(mins => v_dur),
          v_max, v_price, 'instant', 'open',
          substr(md5(gen_random_uuid()::text), 1, 10), 'session')
  returning id into v_match;

  insert into public.session_details (match_id, area, venue_name, address, directions)
  values (v_match, p_area, v_venue,
          nullif(left(trim(coalesce(p_address, '')), 160), ''),
          nullif(left(trim(coalesce(p_directions, '')), 300), ''));
  return v_match;
end;
$$;

-- ── 5. join_match: Drop + Session rules (otherwise as 0027) ──────────────
create or replace function public.join_match(p_match_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_match   public.matches%rowtype;
  v_prof    public.profiles%rowtype;
  v_token   uuid;
  v_taken   int;
  v_meets   boolean;
  v_status  participant_status;
begin
  if v_uid is null then raise exception 'NOT_AUTHED'; end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if not found then raise exception 'NO_MATCH'; end if;
  if v_match.organizer_id = v_uid then raise exception 'OWN_MATCH'; end if;
  if v_match.status <> 'open' then raise exception 'NOT_OPEN'; end if;
  if v_match.kickoff_at <= now() then raise exception 'STARTED'; end if;
  -- S6: held for the Drop.
  if v_match.drop_at is not null and v_match.drop_at > now() then raise exception 'NOT_DROPPED'; end if;
  -- S6: Sessions are earned until 48h before kickoff, then open.
  if v_match.kind = 'session' and now() < v_match.kickoff_at - interval '48 hours'
     and not (public.session_eligibility(v_uid) ->> 'eligible')::boolean then
    raise exception 'NOT_EARNED';
  end if;

  if exists (
    select 1 from public.match_players
    where match_id = p_match_id and user_id = v_uid
      and status in ('requested', 'accepted', 'attended')
  ) then raise exception 'ALREADY_IN'; end if;

  if exists (
    select 1 from public.match_players
    where match_id = p_match_id and user_id = v_uid and status = 'rejected'
  ) then raise exception 'DECLINED'; end if;

  select * into v_prof from public.profiles where id = v_uid;
  if public.is_guest() and v_prof.phone_number is null then raise exception 'NEED_DETAILS'; end if;

  if public.tokens_enabled() then
    select id into v_token from public.tokens
     where owner_id = v_uid and status = 'available'
     order by created_at
     limit 1 for update skip locked;
    if v_token is null then raise exception 'NO_TOKEN'; end if;
  end if;

  v_meets := v_match.join_mode = 'instant'
    and v_prof.skill_level >= coalesce(v_match.min_skill_level, 1)
    and v_prof.reliability_score >= coalesce(v_match.min_reliability_score, 0)
    and (
      v_match.required_positions is null
      or v_prof.preferred_positions && v_match.required_positions
      or 'ANY' = any(v_prof.preferred_positions)
    );
  v_status := (case when v_meets then 'accepted' else 'requested' end)::participant_status;

  if v_token is not null then
    update public.tokens set status = 'committed', committed_match_id = p_match_id where id = v_token;
    insert into public.token_transactions (token_id, user_id, type, match_id, note)
      values (v_token, v_uid, 'commit', p_match_id, 'Committed to match');
  end if;

  insert into public.match_players (match_id, user_id, status, token_id, responded_at)
    values (p_match_id, v_uid, v_status, v_token, case when v_meets then now() else null end)
  on conflict (match_id, user_id) do update
     set status          = excluded.status,
         token_id        = excluded.token_id,
         requested_at    = now(),
         responded_at    = excluded.responded_at,
         cancelled_at    = null,
         team_color      = null,
         check_in_method = null,
         checked_in_at   = null,
         check_in_lat    = null,
         check_in_lng    = null
   where public.match_players.status in ('cancelled_early', 'cancelled_late');
  if not found then raise exception 'ALREADY_IN'; end if;

  if v_meets then
    select count(*) into v_taken from public.match_players
      where match_id = p_match_id and status in ('accepted', 'attended');
    if v_taken >= v_match.max_players then
      update public.matches set status = 'full' where id = p_match_id;
      perform public.assign_teams(p_match_id);
    end if;
  end if;

  return v_status::text;
end;
$$;

-- ── 6. Drop alerts ───────────────────────────────────────────────────────
alter table public.user_settings add column if not exists drop_alerts boolean not null default false;

-- "Email me when it drops" on one game (signed in).
create table if not exists public.drop_reminders (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  match_id   uuid not null references public.matches(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, match_id)
);
alter table public.drop_reminders enable row level security;
revoke all on public.drop_reminders from public, anon, authenticated;
grant select, insert, delete on public.drop_reminders to authenticated;
drop policy if exists "own drop reminders read"   on public.drop_reminders;
drop policy if exists "own drop reminders add"    on public.drop_reminders;
drop policy if exists "own drop reminders remove" on public.drop_reminders;
create policy "own drop reminders read"   on public.drop_reminders for select using (user_id = auth.uid());
create policy "own drop reminders add"    on public.drop_reminders for insert with check (
  user_id = auth.uid()
  and exists (select 1 from public.matches m where m.id = match_id and m.drop_at > now()
                                               and m.status in ('open', 'full') and m.organizer_id <> auth.uid())
);
create policy "own drop reminders remove" on public.drop_reminders for delete using (user_id = auth.uid());

-- One row per (person, dropped game). No grants: server only.
create table if not exists public.drop_alerts_queue (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  match_id   uuid not null references public.matches(id) on delete cascade,
  created_at timestamptz not null default now(),
  emailed_at timestamptz,
  primary key (user_id, match_id)
);
alter table public.drop_alerts_queue enable row level security;
revoke all on public.drop_alerts_queue from public, anon, authenticated;

-- Announce games whose Drop has come: queue an email for reminder holders
-- and for people with Drop alerts on in the game's area (not the organiser).
create or replace function public.run_drops()
returns int language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  with dropped as (
    update public.matches
       set drop_announced_at = now()
     where drop_at is not null and drop_at <= now() and drop_announced_at is null
       and status in ('open', 'full') and kickoff_at > now()
    returning id, organizer_id, location_id
  ), recipients as (
    select r.user_id, d.id as match_id, d.organizer_id
      from public.drop_reminders r join dropped d on d.id = r.match_id
    union
    select s.user_id, d.id, d.organizer_id
      from dropped d
      join public.locations l     on l.id = d.location_id
      join public.user_settings s on s.drop_alerts
      join public.profiles p      on p.id = s.user_id
     where public.area_for(l.neighborhood) <> 'other'
       and public.area_for(p.neighborhood) = public.area_for(l.neighborhood)
  )
  insert into public.drop_alerts_queue (user_id, match_id)
  select user_id, match_id from recipients where user_id <> organizer_id
  on conflict (user_id, match_id) do nothing;
  get diagnostics n = row_count;
  return n;
end;
$$;

create or replace view private.due_drop_alert_emails as
  select q.user_id, q.match_id, u.email::text as email, p.name as recipient_name,
         m.share_slug, m.title, m.kickoff_at, l.name as venue, l.neighborhood,
         (m.max_players - (select count(*) from public.match_players t
                            where t.match_id = m.id and t.status in ('accepted', 'attended')))::int as spots_left
    from public.drop_alerts_queue q
    join public.matches m        on m.id = q.match_id
    left join public.locations l on l.id = m.location_id
    join auth.users u            on u.id = q.user_id
    join public.profiles p       on p.id = q.user_id
   where q.emailed_at is null
     and m.status = 'open' and m.kickoff_at > now() + interval '1 hour'
     and not coalesce(u.is_anonymous, false) and coalesce(u.email, '') <> ''
     and not exists (select 1 from public.match_players me
                      where me.match_id = q.match_id and me.user_id = q.user_id
                        and me.status in ('requested', 'accepted', 'attended'));
revoke all on private.due_drop_alert_emails from public, anon, authenticated;

create or replace function public.drop_alert_emails_due()
returns int language sql stable security definer set search_path = public as $$
  select count(distinct user_id)::int from private.due_drop_alert_emails;
$$;

-- One email per person listing every game that dropped for them.
create or replace function public.claim_drop_alert_emails(p_limit int default 30)
returns table (email text, name text, games jsonb)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  return query
  with due as (
    select * from private.due_drop_alert_emails
  ), people as (
    select distinct d.user_id from due d
     order by d.user_id
     limit greatest(1, least(coalesce(p_limit, 30), 100))
  ), marked as (
    update public.drop_alerts_queue q set emailed_at = now()
      from due
     where q.user_id = due.user_id and q.match_id = due.match_id and q.emailed_at is null
       and due.user_id in (select user_id from people)
    returning q.user_id, q.match_id
  )
  select d.email, d.recipient_name,
         jsonb_agg(jsonb_build_object('share_slug', d.share_slug, 'title', d.title, 'kickoff_at', d.kickoff_at,
                                      'venue', d.venue, 'neighborhood', d.neighborhood, 'spots_left', d.spots_left)
                   order by d.kickoff_at)
    from due d
    join marked mk on mk.user_id = d.user_id and mk.match_id = d.match_id
   group by d.user_id, d.email, d.recipient_name;
end;
$$;

-- ── 7. "Still coming?" email knows about Sessions (location now visible) ─
drop function if exists public.claim_checkin_emails(int);
create function public.claim_checkin_emails(p_limit int default 50)
returns table (
  stage text, email text, name text, token uuid, kickoff_at timestamptz,
  venue text, title text, share_slug text, organizer_name text, is_session boolean
) language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  return query
  with due as (
    select c.match_player_id,
           case when c.asked_3h_at is not null then '3h' else '24h' end as stage
      from public.match_checkins c
      join public.match_players mp on mp.id = c.match_player_id
      join public.matches m        on m.id = mp.match_id
      join auth.users u            on u.id = mp.user_id
     where mp.status = 'accepted' and mp.confirmed_at is null
       and m.status in ('open', 'full') and m.kickoff_at > now()
       and not coalesce(u.is_anonymous, false) and coalesce(u.email, '') <> ''
       and ((c.asked_3h_at is not null and c.emailed_3h_at is null)
         or (c.asked_3h_at is null and c.asked_24h_at is not null and c.emailed_24h_at is null))
     order by m.kickoff_at
     limit greatest(1, least(coalesce(p_limit, 50), 100))
     for update of c skip locked
  ), marked as (
    update public.match_checkins c
       set emailed_24h_at = coalesce(c.emailed_24h_at, now()),
           emailed_3h_at  = case when due.stage = '3h' then now() else c.emailed_3h_at end
      from due
     where c.match_player_id = due.match_player_id
    returning c.match_player_id, c.token, due.stage
  )
  select marked.stage, u.email::text, p.name, marked.token, m.kickoff_at,
         l.name, m.title, m.share_slug, o.name, (m.kind = 'session')
    from marked
    join public.match_players mp on mp.id = marked.match_player_id
    join public.matches m        on m.id = mp.match_id
    join auth.users u            on u.id = mp.user_id
    join public.profiles p       on p.id = mp.user_id
    left join public.locations l on l.id = m.location_id
    left join public.profiles o  on o.id = m.organizer_id;
end;
$$;

-- ── 8. Cron tick: Drops too ──────────────────────────────────────────────
create or replace function private.checkins_tick()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_secret text;
begin
  perform public.run_checkins();
  perform public.run_drops();

  if public.checkin_emails_due() = 0 and public.regular_alert_emails_due() = 0
     and public.drop_alert_emails_due() = 0 then return; end if;

  begin
    select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'checkins_cron_secret';
  exception when others then
    v_secret := null;  -- no Vault (local tests)
  end;
  if v_secret is null or v_secret = '' then
    raise log 'no-show-checkins: no checkins_cron_secret in Vault, emails not sent';
    return;
  end if;

  begin
    perform net.http_post(
      url     := 'https://5sfindr.com/api/cron/checkins',
      headers := jsonb_build_object('Authorization', 'Bearer ' || v_secret, 'Content-Type', 'application/json'),
      body    := '{}'::jsonb
    );
  exception when others then
    raise warning 'no-show-checkins: ping failed: %', sqlerrm;
  end;
end;
$$;

-- ── 9. Grants (0019 style) ───────────────────────────────────────────────
revoke execute on function public.matches_drop_session_guard()          from public, anon, authenticated;
revoke execute on function public.captain_areas(uuid)                   from public, anon, authenticated;
revoke execute on function public.session_eligibility(uuid)             from public, anon, authenticated;
revoke execute on function public.run_drops()                           from public, anon, authenticated;
revoke execute on function public.drop_alert_emails_due()               from public, anon, authenticated;
revoke execute on function public.claim_drop_alert_emails(int)          from public, anon, authenticated;
revoke execute on function public.claim_checkin_emails(int)             from public, anon, authenticated;
revoke execute on function private.checkins_tick()                      from public, anon, authenticated;
grant  execute on function public.claim_drop_alert_emails(int)          to service_role;
grant  execute on function public.claim_checkin_emails(int)             to service_role;

-- area_for is a pure keyword match (no data); drop_schedule only reads the Drop time.
revoke execute on function public.area_for(text)                        from public;
grant  execute on function public.area_for(text)                        to anon, authenticated;
revoke execute on function public.drop_schedule()                       from public;
grant  execute on function public.drop_schedule()                       to anon, authenticated;
-- drop_slot_before runs inside the (invoker) guard trigger on a signed-in insert.
revoke execute on function public.drop_slot_before(timestamptz)         from public, anon;
grant  execute on function public.drop_slot_before(timestamptz)         to authenticated;

revoke execute on function public.my_captain_areas()                    from public, anon;
revoke execute on function public.my_session_eligibility()              from public, anon;
revoke execute on function public.create_session(text, timestamptz, int, int, int, text, text, text, text) from public, anon;
grant  execute on function public.my_captain_areas()                    to authenticated;
grant  execute on function public.my_session_eligibility()              to authenticated;
grant  execute on function public.create_session(text, timestamptz, int, int, int, text, text, text, text) to authenticated;

revoke execute on function public.join_match(uuid)                      from public, anon;
grant  execute on function public.join_match(uuid)                      to authenticated;
