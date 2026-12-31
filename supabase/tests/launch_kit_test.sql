-- S7 launch kit (0035): claim emails, unsubscribe, area news.
-- Runs on the throwaway cluster from run-local.sh, in a rolled-back transaction.
begin;

do $$
declare
  r        record;
  v_n      int;
  v_id     uuid;
  v_unsub  uuid;
  v_hash   text;
begin
  delete from public.waitlist;
  delete from public.area_unlocks;

  -- 60 opted-in people in the south, plus every kind of row that must be skipped.
  for i in 1..60 loop
    insert into public.waitlist (name, email, whatsapp, role, roles, neighbourhood, neighbourhoods, home_neighbourhood,
                                 consent_profile, consent_email, consent_version, referral_code)
    values ('P' || i, 'lk_' || i || '@test.co', '+2782' || lpad(i::text, 7, '0'), 'player', '{player}',
            'Rondebosch / Newlands', '{"Rondebosch / Newlands"}', 'Rondebosch / Newlands', true, true, 't', 'Z' || lpad(i::text, 5, '0'));
  end loop;
  update public.waitlist set consent_email = false, consent_whatsapp = true where email = 'lk_1@test.co';
  update public.waitlist set is_test = true where email = 'lk_2@test.co';
  update public.waitlist set neighbourhoods = '{"Century City / Milnerton"}', home_neighbourhood = 'Century City / Milnerton',
                             neighbourhood = 'Century City / Milnerton' where email = 'lk_4@test.co';
  insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
    values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'LK_3@test.co', '{"name":"Has account"}');

  -- Both switches start OFF: nothing is handed out, nothing is marked.
  if (select claim_emails_on or area_news_on from public.app_config) then raise exception 'LK FAIL: a switch defaults to on'; end if;
  select count(*) into v_n from public.claim_profile_emails(25);
  if v_n <> 0 or exists (select 1 from public.waitlist where claim_email_at is not null)
    then raise exception 'LK FAIL: claim emails went out with the switch off'; end if;
  perform private.launch_tick();  -- no-op

  update public.app_config set claim_emails_on = true;

  -- 57 are due (60 minus WhatsApp-only, test row, existing account).
  if (public.launch_email_stats() ->> 'claim_due')::int <> 57
    then raise exception 'LK FAIL: due = %', public.launch_email_stats(); end if;

  create temp table lk_sent on commit drop as select * from public.claim_profile_emails(25);
  insert into lk_sent select * from public.claim_profile_emails(25);
  if (select count(*) from lk_sent) <> 50 or (select count(distinct email) from lk_sent) <> 50
    then raise exception 'LK FAIL: two batches should be 50 different people'; end if;
  if exists (select 1 from lk_sent where email in ('lk_1@test.co', 'lk_2@test.co', 'lk_3@test.co'))
    then raise exception 'LK FAIL: emailed someone who must be skipped'; end if;

  -- Daily cap: 7 people are left but today's 50 are gone.
  select count(*) into v_n from public.claim_profile_emails(25);
  if v_n <> 0 then raise exception 'LK FAIL: cap ignored, % more', v_n; end if;

  -- Link token: only its hash is stored.
  select * into r from lk_sent limit 1;
  select claim_token_hash into v_hash from public.waitlist where id = r.id;
  if length(r.claim_token) <> 64 or v_hash = r.claim_token
     or v_hash <> encode(sha256(convert_to(r.claim_token, 'UTF8')), 'hex')
    then raise exception 'LK FAIL: token hash'; end if;

  -- Next day: the last 7, minus one who unsubscribed meanwhile. Never a repeat.
  update public.waitlist set claim_email_at = claim_email_at - interval '1 day' where claim_email_at is not null;
  select id, unsub_token into v_id, v_unsub from public.waitlist where email = 'lk_60@test.co';
  if not public.unsubscribe_waitlist(v_unsub) or not public.unsubscribe_waitlist(v_unsub)
    then raise exception 'LK FAIL: unsubscribe'; end if;
  if public.unsubscribe_waitlist(gen_random_uuid()) then raise exception 'LK FAIL: unknown token accepted'; end if;
  if (select consent_email or email_unsubscribed_at is null from public.waitlist where id = v_id)
    then raise exception 'LK FAIL: consent still on'; end if;
  insert into lk_sent select * from public.claim_profile_emails(25);
  if (select count(*) from lk_sent) <> 56 or (select count(distinct email) from lk_sent) <> 56
    then raise exception 'LK FAIL: day two repeated someone or emailed the unsubscribed'; end if;

  -- Area news: off = nothing, even with an unlocked area.
  insert into public.area_unlocks (area, players, weekly_games) values ('southern', 51, 3);
  select count(*) into v_n from public.claim_area_unlock_emails(100);
  if v_n <> 0 then raise exception 'LK FAIL: area news went out with the switch off'; end if;
  update public.app_config set area_news_on = true;

  -- Someone who joins after the unlock isn't told about it.
  update public.waitlist set created_at = now() + interval '1 hour' where email = 'lk_5@test.co';
  -- 60 minus: WhatsApp-only, test, northern, late joiner, unsubscribed = 55.
  -- (Having an account doesn't matter here.)
  if (public.launch_email_stats() ->> 'area_due')::int <> 55
    then raise exception 'LK FAIL: area due = %', public.launch_email_stats(); end if;
  -- 6 claim emails went out today, so 44 of the shared 50 are left.
  create temp table lk_area on commit drop as select * from public.claim_area_unlock_emails(100);
  if (select count(*) from lk_area) <> 44 then raise exception 'LK FAIL: shared cap, got %', (select count(*) from lk_area); end if;
  if not exists (select 1 from lk_area where email = 'lk_3@test.co' and players = 51 and weekly_games = 3)
     or exists (select 1 from lk_area where email in ('lk_1@test.co','lk_2@test.co','lk_4@test.co','lk_5@test.co','lk_60@test.co'))
    then raise exception 'LK FAIL: wrong area audience'; end if;
  update public.area_unlock_emails set sent_at = sent_at - interval '1 day';
  update public.waitlist set claim_email_at = claim_email_at - interval '1 day' where claim_email_at is not null;
  insert into lk_area select * from public.claim_area_unlock_emails(100);
  if (select count(*) from lk_area) <> 55 or (select count(distinct email) from lk_area) <> 55
    then raise exception 'LK FAIL: area news repeated or missed someone'; end if;

  -- An area unlocks once, for good.
  begin insert into public.area_unlocks (area, players, weekly_games) values ('southern', 60, 4);
        raise exception 'LK FAIL: area unlocked twice';
  exception when unique_violation then null; end;
  -- Old news isn't sent.
  delete from public.area_unlock_emails;
  update public.area_unlocks set unlocked_at = now() - interval '15 days';
  update public.waitlist set created_at = now() - interval '30 days';
  if (public.launch_email_stats() ->> 'area_due')::int <> 0 then raise exception 'LK FAIL: stale unlock still due'; end if;

  -- Lockdown.
  set local role anon;
  perform area from public.area_unlocks;  -- public
  begin perform public.claim_profile_emails(1); raise exception 'LK FAIL: anon claimed emails';
  exception when insufficient_privilege then null; end;
  begin perform public.unsubscribe_waitlist(v_unsub); raise exception 'LK FAIL: anon unsubscribe rpc';
  exception when insufficient_privilege then null; end;
  begin insert into public.area_unlocks values ('northern', now(), 1, 1); raise exception 'LK FAIL: anon unlocked an area';
  exception when insufficient_privilege then null; end;
  reset role;
  set local role authenticated;
  begin perform public.claim_area_unlock_emails(1); raise exception 'LK FAIL: user claimed area emails';
  exception when insufficient_privilege then null; end;
  begin perform public.launch_email_stats(); raise exception 'LK FAIL: user read stats';
  exception when insufficient_privilege then null; end;
  begin perform count(*) from public.area_unlock_emails; raise exception 'LK FAIL: user read area emails';
  exception when insufficient_privilege then null; end;
  reset role;

  raise notice 'LAUNCH KIT PASSED — claim emails (opt-in only, once, daily cap, off by default), unsubscribe, area news';
end $$;

rollback;
