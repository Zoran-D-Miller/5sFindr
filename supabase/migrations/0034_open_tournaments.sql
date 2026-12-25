-- ════════════════════════════════════════════════════════════════════════
--  Tournaments in the feed. The organiser chooses: listed = anyone can find
--  it in the feed; not listed = only people with the link. Tournaments made
--  before this stay link-only until their organiser ticks the box.
--  Safe with the app version before this one: p_listed is optional.
-- ════════════════════════════════════════════════════════════════════════

alter table public.tournaments add column if not exists listed boolean not null default false;
create index if not exists tournaments_listed_idx on public.tournaments (starts_at) where listed;

-- Same as 0033 plus p_listed (null = leave as it is).
drop function if exists public.save_tournament(uuid, text, text, timestamptz, int, text, int, int, int, text, text);
create or replace function public.save_tournament(
  p_id uuid, p_name text, p_venue text, p_starts_at timestamptz, p_max_teams int, p_format text,
  p_group_count int, p_match_min int, p_pitches int, p_entry_fee text, p_payment_details text,
  p_listed boolean default null)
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
    insert into public.tournaments (organizer_id, name, venue, starts_at, max_teams, format, group_count, match_min, pitches, entry_fee, listed)
    values (v_uid, v_name, v_venue, p_starts_at, p_max_teams, p_format, p_group_count, p_match_min, p_pitches, v_fee, coalesce(p_listed, false))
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
           group_count = p_group_count, match_min = p_match_min, pitches = p_pitches, entry_fee = v_fee,
           listed = coalesce(p_listed, listed)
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

-- Same as 0033 plus 'listed'.
create or replace function public.get_tournament(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', t.id, 'slug', t.share_slug, 'name', t.name, 'venue', t.venue, 'startsAt', t.starts_at,
    'maxTeams', t.max_teams, 'format', t.format, 'groups', t.group_count, 'matchMin', t.match_min,
    'pitches', t.pitches, 'entryFee', t.entry_fee, 'status', t.status, 'listed', t.listed, 'organizer', o.name,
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

-- The feed's "Tournaments": listed ones I'm not already part of. No captains,
-- phone numbers or payment details.
create or replace function public.open_tournaments()
returns table (slug text, name text, venue text, starts_at timestamptz, status text, teams int, max_teams int, entry_fee text)
language sql stable security definer set search_path = public as $$
  select t.share_slug, t.name, t.venue, t.starts_at, t.status,
         (select count(*)::int from public.tournament_teams x where x.tournament_id = t.id), t.max_teams::int, t.entry_fee
    from public.tournaments t
   where t.listed and t.status <> 'cancelled' and t.starts_at > now() - interval '12 hours'
     and t.organizer_id is distinct from auth.uid()
     and not exists (select 1 from public.tournament_teams x where x.tournament_id = t.id and x.captain_id = auth.uid())
   order by t.starts_at
   limit 30;
$$;

revoke all on function public.save_tournament(uuid, text, text, timestamptz, int, text, int, int, int, text, text, boolean) from public, anon, authenticated;
revoke all on function public.open_tournaments() from public, anon, authenticated;
grant execute on function public.save_tournament(uuid, text, text, timestamptz, int, text, int, int, int, text, text, boolean) to authenticated;
grant execute on function public.open_tournaments() to anon, authenticated;
