-- ════════════════════════════════════════════════════════════════════════
--  Tournaments: an organiser runs a small 5-a-side tournament by themselves.
--
--  Additive only: four new tables + functions, nothing existing is changed.
--
--  Access: the tables have RLS on with NO policies and no grants, so the API
--  can't read or write them directly. Everything goes through the functions
--  below, which check who is asking:
--    · reading   get_tournament(slug): needs the link. Payment details only for
--                the organiser and entered captains; captains' names, numbers
--                and who has paid only for the organiser.
--    · organiser everything on their own tournament.
--    · captain   (guest or member) enters one team, renames it, withdraws it
--                before the fixtures are made.
--  Standings and the bracket are not stored: src/lib/tournament.ts works them
--  out from the scores.
-- ════════════════════════════════════════════════════════════════════════

create table if not exists public.tournaments (
  id           uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  share_slug   text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  name         text not null check (char_length(name) between 1 and 60),
  venue        text not null check (char_length(venue) between 1 and 80),
  starts_at    timestamptz not null,
  max_teams    smallint not null check (max_teams between 4 and 16),
  format       text not null check (format in ('round_robin', 'groups_knockout')),
  group_count  smallint not null default 0,
  match_min    smallint not null check (match_min between 5 and 90),
  pitches      smallint not null check (pitches between 1 and 4),
  entry_fee    text check (char_length(entry_fee) between 1 and 60),
  status       text not null default 'open' check (status in ('open', 'live', 'cancelled')),
  created_at   timestamptz not null default now(),
  check ((format = 'round_robin' and group_count = 0) or (format = 'groups_knockout' and group_count in (2, 4)))
);
create index if not exists tournaments_organizer_idx on public.tournaments (organizer_id, starts_at);

create table if not exists public.tournament_payment_info (
  tournament_id uuid primary key references public.tournaments(id) on delete cascade,
  details       text not null check (char_length(details) between 1 and 300)
);

create table if not exists public.tournament_teams (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 30),
  captain_id    uuid references public.profiles(id) on delete set null,  -- null = added by the organiser
  paid_at       timestamptz,
  group_no      smallint not null default 0,
  seed          smallint,
  created_at    timestamptz not null default now(),
  unique (tournament_id, id),
  unique (tournament_id, captain_id)
);
create unique index if not exists tournament_teams_name_idx on public.tournament_teams (tournament_id, lower(name));
create index if not exists tournament_teams_captain_idx on public.tournament_teams (captain_id);

create table if not exists public.tournament_fixtures (
  id            uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  stage         text not null check (stage in ('group', 'qf', 'sf', 'final')),
  group_no      smallint not null default 0 check (group_no between 0 and 4),
  n             smallint not null check (n between 1 and 120),
  slot          smallint not null check (slot between 0 and 200),
  pitch         smallint not null check (pitch between 1 and 4),
  home_id       uuid,
  away_id       uuid,
  home_score    smallint check (home_score between 0 and 99),
  away_score    smallint check (away_score between 0 and 99),
  pens          text check (pens in ('home', 'away')),
  unique (tournament_id, stage, n),
  unique (tournament_id, slot, pitch),
  foreign key (tournament_id, home_id) references public.tournament_teams (tournament_id, id),
  foreign key (tournament_id, away_id) references public.tournament_teams (tournament_id, id),
  check ((stage = 'group') = (home_id is not null) and (stage = 'group') = (away_id is not null)),
  check (home_id <> away_id),
  check ((home_score is null) = (away_score is null)),
  check (pens is null or (stage <> 'group' and home_score = away_score))
);

alter table public.tournaments             enable row level security;
alter table public.tournament_payment_info enable row level security;
alter table public.tournament_teams        enable row level security;
alter table public.tournament_fixtures     enable row level security;
revoke all on public.tournaments, public.tournament_payment_info,
              public.tournament_teams, public.tournament_fixtures from public, anon, authenticated;

-- ── Helpers (internal) ───────────────────────────────────────────────────
-- Locks the tournament row and checks the caller runs it.
create or replace function public.tournament_for_organizer(p_id uuid)
returns public.tournaments language plpgsql security definer set search_path = public as $$
declare t public.tournaments;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHED'; end if;
  select * into t from public.tournaments where id = p_id and organizer_id = auth.uid() for update;
  if not found then raise exception 'NOT_ORGANIZER'; end if;
  if t.status = 'cancelled' then raise exception 'TOURNAMENT_OFF'; end if;
  return t;
end;
$$;

create or replace function public.clean_team_name(p_name text)
returns text language plpgsql immutable set search_path = public as $$
declare v text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if char_length(v) < 1 or char_length(v) > 30 then raise exception 'BAD_TEAM_NAME'; end if;
  return v;
end;
$$;

-- ── Organiser: create, edit, cancel ──────────────────────────────────────
-- p_id null = create. Returns the share slug.
create or replace function public.save_tournament(
  p_id uuid, p_name text, p_venue text, p_starts_at timestamptz, p_max_teams int, p_format text,
  p_group_count int, p_match_min int, p_pitches int, p_entry_fee text, p_payment_details text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  t       public.tournaments;
  v_name  text := trim(coalesce(p_name, ''));
  v_venue text := trim(coalesce(p_venue, ''));
  v_fee   text := nullif(trim(coalesce(p_entry_fee, '')), '');
  v_pay   text := nullif(trim(coalesce(p_payment_details, '')), '');
begin
  if v_uid is null then raise exception 'NOT_AUTHED'; end if;
  if public.is_guest() then raise exception 'GUEST_ORGANISER'; end if;
  if p_starts_at is null or p_starts_at > now() + interval '1 year' then raise exception 'BAD_START'; end if;

  if p_id is null then
    if p_starts_at < now() then raise exception 'BAD_START'; end if;
    -- Lock the profile row so two quick taps can't both pass the limit.
    perform 1 from public.profiles where id = v_uid for update;
    if (select count(*) from public.tournaments where organizer_id = v_uid and created_at > now() - interval '1 day') >= 10
      then raise exception 'TOURNAMENT_LIMIT'; end if;
    insert into public.tournaments (organizer_id, name, venue, starts_at, max_teams, format, group_count, match_min, pitches, entry_fee)
    values (v_uid, v_name, v_venue, p_starts_at, p_max_teams, p_format, p_group_count, p_match_min, p_pitches, v_fee)
    returning * into t;
  else
    t := public.tournament_for_organizer(p_id);
    -- Once fixtures exist the plan is fixed; name, place, start time, game length and money can still change.
    if t.status = 'live' and (p_max_teams, p_format, p_group_count, p_pitches)
         is distinct from (t.max_teams::int, t.format, t.group_count::int, t.pitches::int)
      then raise exception 'FIXTURES_SET'; end if;
    if p_max_teams < (select count(*) from public.tournament_teams where tournament_id = p_id)
      then raise exception 'BELOW_TEAMS'; end if;
    update public.tournaments
       set name = v_name, venue = v_venue, starts_at = p_starts_at, max_teams = p_max_teams, format = p_format,
           group_count = p_group_count, match_min = p_match_min, pitches = p_pitches, entry_fee = v_fee
     where id = p_id;
  end if;

  if v_pay is null then
    delete from public.tournament_payment_info where tournament_id = t.id;
  else
    insert into public.tournament_payment_info (tournament_id, details) values (t.id, v_pay)
    on conflict (tournament_id) do update set details = excluded.details;
  end if;
  return t.share_slug;
end;
$$;

create or replace function public.cancel_tournament(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.tournament_for_organizer(p_id);
  update public.tournaments set status = 'cancelled' where id = p_id;
end;
$$;

-- ── Teams ────────────────────────────────────────────────────────────────
-- Shared by "captain enters" and "organiser adds". Caller holds the row lock.
create or replace function public.insert_team(t public.tournaments, p_name text, p_captain uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_name text := public.clean_team_name(p_name);
begin
  if t.status <> 'open' then raise exception 'ENTRIES_CLOSED'; end if;
  if (select count(*) from public.tournament_teams where tournament_id = t.id) >= t.max_teams
    then raise exception 'TOURNAMENT_FULL'; end if;
  if exists (select 1 from public.tournament_teams where tournament_id = t.id and lower(name) = lower(v_name))
    then raise exception 'TEAM_NAME_TAKEN'; end if;
  insert into public.tournament_teams (tournament_id, name, captain_id) values (t.id, v_name, p_captain) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.enter_tournament(p_slug text, p_team_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); t public.tournaments;
begin
  if v_uid is null then raise exception 'NOT_AUTHED'; end if;
  select * into t from public.tournaments where share_slug = p_slug for update;
  if not found then raise exception 'NO_TOURNAMENT'; end if;
  if t.status = 'cancelled' then raise exception 'TOURNAMENT_OFF'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and phone_number is not null)
    then raise exception 'NEED_DETAILS'; end if;
  if exists (select 1 from public.tournament_teams where tournament_id = t.id and captain_id = v_uid)
    then raise exception 'ALREADY_ENTERED'; end if;
  return public.insert_team(t, p_team_name, v_uid);
end;
$$;

create or replace function public.add_tournament_team(p_id uuid, p_team_name text)
returns uuid language plpgsql security definer set search_path = public as $$
begin
  return public.insert_team(public.tournament_for_organizer(p_id), p_team_name, null);
end;
$$;

-- Organiser: any team in their tournament. Captain: their own team only.
create or replace function public.team_for_editor(p_team_id uuid)
returns public.tournaments language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); t public.tournaments;
begin
  if v_uid is null then raise exception 'NOT_AUTHED'; end if;
  select tt.* into t from public.tournaments tt
    join public.tournament_teams tm on tm.tournament_id = tt.id
   where tm.id = p_team_id and (tt.organizer_id = v_uid or tm.captain_id = v_uid)
     for update of tt;
  if not found then raise exception 'NOT_YOUR_TEAM'; end if;
  if t.status = 'cancelled' then raise exception 'TOURNAMENT_OFF'; end if;
  return t;
end;
$$;

create or replace function public.rename_tournament_team(p_team_id uuid, p_name text)
returns void language plpgsql security definer set search_path = public as $$
declare t public.tournaments; v_name text := public.clean_team_name(p_name);
begin
  t := public.team_for_editor(p_team_id);
  if exists (select 1 from public.tournament_teams
              where tournament_id = t.id and id <> p_team_id and lower(name) = lower(v_name))
    then raise exception 'TEAM_NAME_TAKEN'; end if;
  update public.tournament_teams set name = v_name where id = p_team_id;
end;
$$;

create or replace function public.remove_tournament_team(p_team_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare t public.tournaments;
begin
  t := public.team_for_editor(p_team_id);
  if t.status <> 'open' then raise exception 'FIXTURES_SET'; end if;
  delete from public.tournament_teams where id = p_team_id;
end;
$$;

create or replace function public.set_team_paid(p_team_id uuid, p_paid boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.tournament_teams tm
     set paid_at = case when p_paid then coalesce(tm.paid_at, now()) else null end
    from public.tournaments t
   where tm.id = p_team_id and t.id = tm.tournament_id and t.organizer_id = auth.uid();
  if not found then raise exception 'NOT_ORGANIZER'; end if;
end;
$$;

-- ── Fixtures ─────────────────────────────────────────────────────────────
-- The plan comes from makeDraw() in src/lib/tournament.ts. Only the organiser
-- can send one, only for their own teams (foreign keys), and only while no
-- fixtures exist. p_teams must cover exactly the teams entered right now.
create or replace function public.save_fixtures(p_id uuid, p_teams jsonb, p_fixtures jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare t public.tournaments; v_n int;
begin
  t := public.tournament_for_organizer(p_id);
  if t.status <> 'open' then raise exception 'FIXTURES_SET'; end if;
  if jsonb_array_length(p_fixtures) not between 1 and 140 then raise exception 'BAD_FIXTURES'; end if;

  update public.tournament_teams tm set seed = x.seed, group_no = x."group"
    from jsonb_to_recordset(p_teams) as x(id uuid, seed int, "group" int)
   where tm.id = x.id and tm.tournament_id = p_id;
  get diagnostics v_n = row_count;
  if v_n <> jsonb_array_length(p_teams)
     or v_n <> (select count(*) from public.tournament_teams where tournament_id = p_id)
    then raise exception 'TEAMS_CHANGED'; end if;

  insert into public.tournament_fixtures (tournament_id, stage, group_no, n, slot, pitch, home_id, away_id)
  select p_id, x.stage, x."group", x.n, x.slot, x.pitch, x.home, x.away
    from jsonb_to_recordset(p_fixtures)
      as x(stage text, "group" int, n int, slot int, pitch int, home uuid, away uuid);
  update public.tournaments set status = 'live' where id = p_id;
end;
$$;

-- Start over: deletes the fixtures and any scores, and reopens entries.
create or replace function public.clear_fixtures(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.tournament_for_organizer(p_id);
  delete from public.tournament_fixtures where tournament_id = p_id;
  update public.tournament_teams set group_no = 0, seed = null where tournament_id = p_id;
  update public.tournaments set status = 'open' where id = p_id;
end;
$$;

-- Enter, correct or (both scores null) clear a score. Knockout teams are worked
-- out from earlier results, so the earlier games must be in first, and a result
-- can't change once a game that depends on it has a score.
create or replace function public.set_fixture_score(p_fixture_id uuid, p_home int, p_away int, p_pens text)
returns void language plpgsql security definer set search_path = public as $$
declare f public.tournament_fixtures; v_has_qf boolean;
begin
  select * into f from public.tournament_fixtures where id = p_fixture_id;
  if not found then raise exception 'NOT_ORGANIZER'; end if;
  perform public.tournament_for_organizer(f.tournament_id);
  if (p_home is null) <> (p_away is null) or p_home not between 0 and 99 or p_away not between 0 and 99
    then raise exception 'BAD_SCORE'; end if;
  if f.stage <> 'group' and p_home = p_away and (p_pens is null or p_pens not in ('home', 'away'))
    then raise exception 'NEED_PENS'; end if;

  select exists (select 1 from public.tournament_fixtures where tournament_id = f.tournament_id and stage = 'qf') into v_has_qf;

  if exists (select 1 from public.tournament_fixtures d
              where d.tournament_id = f.tournament_id and d.home_score is not null and (
                (f.stage = 'group' and d.stage <> 'group')
                or (f.stage = 'qf' and d.stage = 'sf' and d.n = (f.n + 1) / 2)
                or (f.stage = 'sf' and d.stage = 'final')))
    then raise exception 'LATER_GAME_PLAYED'; end if;

  if p_home is not null and exists (
       select 1 from public.tournament_fixtures e
        where e.tournament_id = f.tournament_id and e.home_score is null and (
          (e.stage = 'group' and (f.stage = 'qf' or (f.stage = 'sf' and not v_has_qf)))
          or (e.stage = 'qf' and f.stage = 'sf' and (e.n + 1) / 2 = f.n)
          or (e.stage = 'sf' and f.stage = 'final')))
    then raise exception 'EARLIER_GAME_OPEN'; end if;

  update public.tournament_fixtures
     set home_score = p_home, away_score = p_away,
         pens = case when f.stage <> 'group' and p_home = p_away then p_pens end
   where id = p_fixture_id;
end;
$$;

-- ── Reading ──────────────────────────────────────────────────────────────
create or replace function public.get_tournament(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', t.id, 'slug', t.share_slug, 'name', t.name, 'venue', t.venue, 'startsAt', t.starts_at,
    'maxTeams', t.max_teams, 'format', t.format, 'groups', t.group_count, 'matchMin', t.match_min,
    'pitches', t.pitches, 'entryFee', t.entry_fee, 'status', t.status, 'organizer', o.name,
    'isOrganizer', a.org, 'myTeamId', a.team_id,
    'hasDetails', exists (select 1 from public.profiles p where p.id = auth.uid() and p.phone_number is not null),
    'paymentDetails', case when a.org or a.team_id is not null
      then (select details from public.tournament_payment_info where tournament_id = t.id) end,
    'teams', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', tm.id, 'name', tm.name, 'group', tm.group_no, 'seed', coalesce(tm.seed, 0))
        || case when a.org then jsonb_build_object('captain', c.name, 'phone', c.phone_number, 'paid', tm.paid_at is not null)
                when tm.id = a.team_id then jsonb_build_object('paid', tm.paid_at is not null)
                else '{}'::jsonb end
        order by tm.created_at, tm.id)
      from public.tournament_teams tm left join public.profiles c on c.id = tm.captain_id
      where tm.tournament_id = t.id), '[]'::jsonb),
    'fixtures', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'stage', f.stage, 'group', f.group_no, 'n', f.n, 'slot', f.slot, 'pitch', f.pitch,
        'home', f.home_id, 'away', f.away_id, 'homeScore', f.home_score, 'awayScore', f.away_score, 'pens', f.pens)
        order by f.slot, f.pitch)
      from public.tournament_fixtures f where f.tournament_id = t.id), '[]'::jsonb))
  from public.tournaments t
  join public.profiles o on o.id = t.organizer_id
  cross join lateral (
    select coalesce(t.organizer_id = auth.uid(), false) as org,
           (select id from public.tournament_teams where tournament_id = t.id and captain_id = auth.uid()) as team_id
  ) a
  where t.share_slug = p_slug;
$$;

-- The feed's "Your tournaments": ones I run or entered, until two days after.
create or replace function public.my_tournaments()
returns table (slug text, name text, venue text, starts_at timestamptz, status text, teams int, max_teams int, is_organizer boolean)
language sql stable security definer set search_path = public as $$
  select t.share_slug, t.name, t.venue, t.starts_at, t.status,
         (select count(*)::int from public.tournament_teams x where x.tournament_id = t.id), t.max_teams::int,
         t.organizer_id = auth.uid()
    from public.tournaments t
   where t.status <> 'cancelled' and t.starts_at > now() - interval '2 days'
     and (t.organizer_id = auth.uid()
          or exists (select 1 from public.tournament_teams x where x.tournament_id = t.id and x.captain_id = auth.uid()))
   order by t.starts_at
   limit 20;
$$;

-- ── Who may call what ────────────────────────────────────────────────────
do $$
declare f regprocedure;
begin
  foreach f in array array[
    'public.tournament_for_organizer(uuid)', 'public.clean_team_name(text)',
    'public.insert_team(public.tournaments, text, uuid)', 'public.team_for_editor(uuid)',
    'public.save_tournament(uuid, text, text, timestamptz, int, text, int, int, int, text, text)',
    'public.cancel_tournament(uuid)', 'public.enter_tournament(text, text)', 'public.add_tournament_team(uuid, text)',
    'public.rename_tournament_team(uuid, text)', 'public.remove_tournament_team(uuid)',
    'public.set_team_paid(uuid, boolean)', 'public.save_fixtures(uuid, jsonb, jsonb)', 'public.clear_fixtures(uuid)',
    'public.set_fixture_score(uuid, int, int, text)', 'public.get_tournament(text)', 'public.my_tournaments()'
  ]::regprocedure[] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

grant execute on function public.get_tournament(text) to anon, authenticated;
grant execute on function
  public.save_tournament(uuid, text, text, timestamptz, int, text, int, int, int, text, text),
  public.cancel_tournament(uuid), public.enter_tournament(text, text), public.add_tournament_team(uuid, text),
  public.rename_tournament_team(uuid, text), public.remove_tournament_team(uuid),
  public.set_team_paid(uuid, boolean), public.save_fixtures(uuid, jsonb, jsonb), public.clear_fixtures(uuid),
  public.set_fixture_score(uuid, int, int, text), public.my_tournaments()
  to authenticated;
