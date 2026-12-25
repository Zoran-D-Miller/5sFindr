-- Tournaments (0033): who can see and do what, and the score rules.
-- Run by run-local.sh. Everything is rolled back.
begin;

create function pg_temp.act(p_uid uuid, p_guest boolean default false) returns void language sql as $$
  select set_config('request.jwt.claims',
    case when p_uid is null then '' else json_build_object('sub', p_uid, 'is_anonymous', p_guest)::text end, true);
$$;
-- Runs a statement and expects this error code.
create function pg_temp.fails(p_sql text, p_code text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'EXPECTED % FROM: %', p_code, p_sql;
exception when others then
  if sqlerrm not like '%' || p_code || '%' or sqlerrm like 'EXPECTED %' then raise; end if;
end;
$$;

do $$
declare
  v_org uuid := gen_random_uuid(); v_cap uuid := gen_random_uuid(); v_cap2 uuid := gen_random_uuid(); v_out uuid := gen_random_uuid();
  v_slug text; v_id uuid; j jsonb; v_team uuid; v_t2 uuid; v_ids uuid[]; v_f uuid[]; v_sf uuid[]; v_fin uuid; i int; tb text;
begin
  insert into auth.users (id, email, is_anonymous, raw_user_meta_data) values
    (v_org, 'org@t.test', false, '{"name":"Org"}'), (v_out, 'out@t.test', false, '{"name":"Out"}'),
    (v_cap, null, true, '{}'), (v_cap2, null, true, '{}');

  -- Create: members only, sane input only
  perform pg_temp.act(v_cap, true); set local role authenticated;
  perform pg_temp.fails($q$select public.save_tournament(null,'X','Y',now()+interval '1 day',6,'round_robin',0,15,1,null,null)$q$, 'GUEST_ORGANISER');
  perform pg_temp.act(v_org);
  perform pg_temp.fails($q$select public.save_tournament(null,'X','Y',now()-interval '1 day',6,'round_robin',0,15,1,null,null)$q$, 'BAD_START');
  perform pg_temp.fails($q$select public.save_tournament(null,' ','Y',now()+interval '1 day',6,'round_robin',0,15,1,null,null)$q$, 'check');
  perform pg_temp.fails($q$select public.save_tournament(null,'X','Y',now()+interval '1 day',6,'round_robin',2,15,1,null,null)$q$, 'check');
  v_slug := public.save_tournament(null, 'Summer Cup', 'Green Point', now() + interval '1 day', 6, 'groups_knockout', 2, 15, 1, 'R400 a team', 'FNB 123');
  j := public.get_tournament(v_slug); v_id := (j->>'id')::uuid;
  if not (j->>'isOrganizer')::boolean or j->>'paymentDetails' <> 'FNB 123' then raise exception 'T FAIL: organiser view'; end if;

  -- Tables are closed to the API, whoever asks
  foreach tb in array array['tournaments','tournament_teams','tournament_fixtures','tournament_payment_info'] loop
    perform pg_temp.fails(format('select * from public.%I', tb), 'permission denied');
    perform pg_temp.fails(format('delete from public.%I', tb), 'permission denied');
  end loop;
  perform pg_temp.fails(format('select public.tournament_for_organizer(%L)', v_id), 'permission denied');

  -- Captain (guest): details first, one team, own team only
  perform pg_temp.act(v_cap, true);
  if public.get_tournament(v_slug)->>'paymentDetails' is not null then raise exception 'T FAIL: payment seen before entering'; end if;
  perform pg_temp.fails(format('select public.enter_tournament(%L, %L)', v_slug, 'Reds'), 'NEED_DETAILS');
  perform public.save_guest_details('Sipho', '+27821234567', 'test');
  v_team := public.enter_tournament(v_slug, '  Red   Stars ');
  perform pg_temp.fails(format('select public.enter_tournament(%L, %L)', v_slug, 'Reds 2'), 'ALREADY_ENTERED');
  j := public.get_tournament(v_slug);
  if j->>'paymentDetails' <> 'FNB 123' or j->'teams'->0->>'name' <> 'Red Stars' or (j->'teams'->0) ? 'phone'
    then raise exception 'T FAIL: captain view %', j; end if;

  perform pg_temp.act(v_cap2, true);
  perform public.save_guest_details('Thabo', '+27821234568', 'test');
  perform pg_temp.fails(format('select public.enter_tournament(%L, %L)', v_slug, 'red stars'), 'TEAM_NAME_TAKEN');
  v_t2 := public.enter_tournament(v_slug, 'Blues');
  perform pg_temp.fails(format('select public.rename_tournament_team(%L, %L)', v_team, 'Hacked'), 'NOT_YOUR_TEAM');
  perform pg_temp.fails(format('select public.remove_tournament_team(%L)', v_team), 'NOT_YOUR_TEAM');
  perform pg_temp.fails(format('select public.set_team_paid(%L, true)', v_t2), 'NOT_ORGANIZER');
  perform pg_temp.fails(format('select public.add_tournament_team(%L, %L)', v_id, 'Extra'), 'NOT_ORGANIZER');
  perform public.rename_tournament_team(v_t2, 'Blue Moon');
  j := public.get_tournament(v_slug);
  if (select count(*) from jsonb_array_elements(j->'teams') x where x ? 'paid') <> 1
     or not exists (select 1 from jsonb_array_elements(j->'teams') x where x ? 'paid' and x->>'name' = 'Blue Moon')
    then raise exception 'T FAIL: captain sees only own paid flag'; end if;
  if (select count(*) from public.my_tournaments()) <> 1 then raise exception 'T FAIL: captain list'; end if;

  -- Signed-out visitor with the link; stranger; wrong link
  reset role; perform pg_temp.act(null); set local role anon;
  j := public.get_tournament(v_slug);
  if j->>'paymentDetails' is not null or j::text like '%2782%' or j::text like '%Sipho%' or (j->'teams'->0) ? 'paid' or (j->>'isOrganizer')::boolean
    then raise exception 'T FAIL: visitor sees private data %', j; end if;
  if public.get_tournament('nope') is not null then raise exception 'T FAIL: bad slug'; end if;
  perform pg_temp.fails(format('select public.enter_tournament(%L, %L)', v_slug, 'Anon'), 'permission denied');
  perform pg_temp.fails(format('select public.cancel_tournament(%L)', v_id), 'permission denied');
  reset role; perform pg_temp.act(v_out); set local role authenticated;
  perform pg_temp.fails(format('select public.cancel_tournament(%L)', v_id), 'NOT_ORGANIZER');
  perform pg_temp.fails(format('select public.clear_fixtures(%L)', v_id), 'NOT_ORGANIZER');
  perform pg_temp.fails(format('select public.save_tournament(%L,%L,%L,now(),6,%L,2,15,1,null,null)', v_id, 'Mine', 'X', 'groups_knockout'), 'NOT_ORGANIZER');

  -- Organiser fills up, marks paid
  perform pg_temp.act(v_org);
  for i in 3..6 loop perform public.add_tournament_team(v_id, 'Team ' || i); end loop;
  perform pg_temp.fails(format('select public.add_tournament_team(%L, %L)', v_id, 'Team 7'), 'TOURNAMENT_FULL');
  perform public.set_team_paid(v_team, true);
  j := public.get_tournament(v_slug);
  if not exists (select 1 from jsonb_array_elements(j->'teams') x where x->>'phone' = '+27821234567' and (x->>'paid')::boolean)
    then raise exception 'T FAIL: organiser team info'; end if;
  perform pg_temp.fails(format('select public.save_tournament(%L,%L,%L,now(),4,%L,2,15,1,null,null)', v_id, 'S', 'X', 'groups_knockout'), 'BELOW_TEAMS');

  -- Fixtures: 2 groups of 3, SFs, final
  select array_agg((x->>'id')::uuid) into v_ids from jsonb_array_elements(j->'teams') x;
  perform pg_temp.fails(format('select public.save_fixtures(%L, %L, %L)', v_id,
    jsonb_build_array(jsonb_build_object('id', v_ids[1], 'seed', 1, 'group', 1)),
    '[{"stage":"final","group":0,"n":1,"slot":0,"pitch":1}]'), 'TEAMS_CHANGED');
  perform public.save_fixtures(v_id,
    (select jsonb_agg(jsonb_build_object('id', v_ids[k], 'seed', k, 'group', (k - 1) % 2 + 1)) from generate_series(1, 6) k),
    (select jsonb_agg(jsonb_build_object('stage','group','group',g,'n',n,'slot',n-1,'pitch',1,'home',v_ids[h],'away',v_ids[a]))
       from (values (1,1,1,3),(2,2,2,4),(1,3,1,5),(2,4,2,6),(1,5,3,5),(2,6,4,6)) q(g,n,h,a))
    || '[{"stage":"sf","group":0,"n":1,"slot":6,"pitch":1},{"stage":"sf","group":0,"n":2,"slot":7,"pitch":1},{"stage":"final","group":0,"n":1,"slot":8,"pitch":1}]');
  perform pg_temp.fails(format('select public.add_tournament_team(%L, %L)', v_id, 'Late'), 'ENTRIES_CLOSED');
  perform pg_temp.fails(format('select public.remove_tournament_team(%L)', v_team), 'FIXTURES_SET');
  perform pg_temp.fails(format('select public.save_tournament(%L,%L,%L,now(),6,%L,0,15,1,null,null)', v_id, 'S', 'X', 'round_robin'), 'FIXTURES_SET');
  perform public.save_tournament(v_id, 'Summer Cup', 'New venue', now() + interval '1 hour', 6, 'groups_knockout', 2, 12, 1, null, null);
  if public.get_tournament(v_slug)->>'paymentDetails' is not null then raise exception 'T FAIL: payment not cleared'; end if;

  -- Scores
  j := public.get_tournament(v_slug);
  select array_agg((x->>'id')::uuid) into v_f from jsonb_array_elements(j->'fixtures') x where x->>'stage' = 'group';
  select array_agg((x->>'id')::uuid) into v_sf from jsonb_array_elements(j->'fixtures') x where x->>'stage' = 'sf';
  select (x->>'id')::uuid into v_fin from jsonb_array_elements(j->'fixtures') x where x->>'stage' = 'final';
  perform pg_temp.act(v_cap, true);
  perform pg_temp.fails(format('select public.set_fixture_score(%L, 9, 0, null)', v_f[1]), 'NOT_ORGANIZER');
  perform pg_temp.act(v_org);
  perform pg_temp.fails(format('select public.set_fixture_score(%L, 1, null, null)', v_f[1]), 'BAD_SCORE');
  perform pg_temp.fails(format('select public.set_fixture_score(%L, -1, 0, null)', v_f[1]), 'BAD_SCORE');
  perform pg_temp.fails(format('select public.set_fixture_score(%L, 1, 0, null)', v_sf[1]), 'EARLIER_GAME_OPEN');
  for i in 1..6 loop perform public.set_fixture_score(v_f[i], 2, 1, null); end loop;
  perform public.set_fixture_score(v_f[1], 3, 1, null);
  perform pg_temp.fails(format('select public.set_fixture_score(%L, 1, 1, null)', v_sf[1]), 'NEED_PENS');
  perform public.set_fixture_score(v_sf[1], 1, 1, 'away');
  perform pg_temp.fails(format('select public.set_fixture_score(%L, 0, 1, null)', v_f[1]), 'LATER_GAME_PLAYED');
  perform pg_temp.fails(format('select public.set_fixture_score(%L, 0, 1, null)', v_fin), 'EARLIER_GAME_OPEN');
  perform public.set_fixture_score(v_sf[2], 2, 0, 'home');  -- pens ignored when not level
  perform public.set_fixture_score(v_fin, 1, 0, null);
  perform pg_temp.fails(format('select public.set_fixture_score(%L, 0, 1, null)', v_sf[2]), 'LATER_GAME_PLAYED');
  perform public.set_fixture_score(v_fin, null, null, null);
  perform public.set_fixture_score(v_sf[2], 0, 2, null);

  -- Start over, then cancel
  perform public.clear_fixtures(v_id);
  j := public.get_tournament(v_slug);
  if j->>'status' <> 'open' or jsonb_array_length(j->'fixtures') <> 0 then raise exception 'T FAIL: clear'; end if;
  perform pg_temp.act(v_cap, true);
  perform public.remove_tournament_team(v_team);  -- captain withdraws own team
  perform pg_temp.act(v_org);
  -- An account can still be deleted while its tournament has fixtures.
  perform public.save_fixtures(v_id,
    (select jsonb_agg(jsonb_build_object('id', x->>'id', 'seed', 1, 'group', 1)) from jsonb_array_elements(public.get_tournament(v_slug)->'teams') x),
    jsonb_build_array(jsonb_build_object('stage','group','group',1,'n',1,'slot',0,'pitch',1,'home',v_ids[3],'away',v_ids[4])));
  reset role;
  delete from public.profiles where id = v_cap2;
  if not exists (select 1 from public.tournament_teams where name = 'Blue Moon' and captain_id is null)
    then raise exception 'T FAIL: team lost with its captain'; end if;
  delete from public.profiles where id = v_org;
  if exists (select 1 from public.tournament_teams where tournament_id = v_id) then raise exception 'T FAIL: leftovers'; end if;

  -- The feed: only listed ones, never my own, no private details
  perform pg_temp.act(v_out); set local role authenticated;
  v_slug := public.save_tournament(null, 'Open Cup', 'X', now() + interval '1 day', 4, 'round_robin', 0, 15, 1, null, 'BANK 123', true);
  perform public.save_tournament(null, 'Link Cup', 'X', now() + interval '1 day', 4, 'round_robin', 0, 15, 1, null, null);
  if exists (select 1 from public.open_tournaments()) then raise exception 'T FAIL: own tournament in the open list'; end if;
  reset role; perform set_config('request.jwt.claims', '', true); set local role anon;
  if (select array_agg(o.name) from public.open_tournaments() o) is distinct from array['Open Cup'] then raise exception 'T FAIL: open list'; end if;
  if (select string_agg(o::text, '') from public.open_tournaments() o) like '%BANK%' then raise exception 'T FAIL: payment details listed'; end if;
  reset role; perform pg_temp.act(v_out); set local role authenticated;
  -- An edit that doesn't mention listed keeps it; false takes it off.
  perform public.save_tournament((public.get_tournament(v_slug)->>'id')::uuid, 'Open Cup', 'X', now() + interval '1 day', 4, 'round_robin', 0, 15, 1, null, null);
  if not (public.get_tournament(v_slug)->>'listed')::boolean then raise exception 'T FAIL: listed lost on edit'; end if;
  perform public.save_tournament((public.get_tournament(v_slug)->>'id')::uuid, 'Open Cup', 'X', now() + interval '1 day', 4, 'round_robin', 0, 15, 1, null, null, false);
  if (public.get_tournament(v_slug)->>'listed')::boolean then raise exception 'T FAIL: still listed'; end if;
  reset role;

  -- Cancelled: no more entries
  perform pg_temp.act(v_out); set local role authenticated;
  v_slug := public.save_tournament(null, 'Cup 2', 'X', now() + interval '1 day', 4, 'round_robin', 0, 15, 1, null, null);
  perform public.cancel_tournament((public.get_tournament(v_slug)->>'id')::uuid);
  perform pg_temp.fails(format('select public.enter_tournament(%L, %L)', v_slug, 'Late'), 'TOURNAMENT_OFF');
  reset role;
  raise notice 'TOURNAMENTS PASSED';
end $$;

rollback;
