-- Transactional RLS smoke test. All temporary test rows are rolled back.
begin;

create temporary table birth_plan_rls_test_users on commit drop as
select '00000000-0000-4000-8000-000000000009'::uuid as user_a,
       '00000000-0000-4000-8000-000000000015'::uuid as user_b,
       '00000000-0000-4000-8000-000000000016'::uuid as user_c;

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
select user_id, 'authenticated', 'authenticated', email, '', now(),
       '{}'::jsonb, '{}'::jsonb, now(), now()
from (
  select user_a as user_id, 'birth-plan-rls-a@example.test' as email from birth_plan_rls_test_users
  union all
  select user_b, 'birth-plan-rls-b@example.test' from birth_plan_rls_test_users
  union all
  select user_c, 'birth-plan-rls-c@example.test' from birth_plan_rls_test_users
) as test_users;

insert into public.profiles (id, nama, email)
select user_id, email, email
from (
  select user_a as user_id, 'birth-plan-rls-a@example.test' as email from birth_plan_rls_test_users
  union all
  select user_b, 'birth-plan-rls-b@example.test' from birth_plan_rls_test_users
  union all
  select user_c, 'birth-plan-rls-c@example.test' from birth_plan_rls_test_users
) as test_users;

select set_config('siaga.rls_test.user_a', user_a::text, true),
       set_config('siaga.rls_test.user_b', user_b::text, true),
       set_config('siaga.rls_test.user_c', user_c::text, true)
from birth_plan_rls_test_users;

insert into public.birth_plans (user_id, penolong)
values (current_setting('siaga.rls_test.user_a')::uuid, 'rls-test-a'),
       (current_setting('siaga.rls_test.user_b')::uuid, 'rls-test-b')
on conflict (user_id) do update set penolong = excluded.penolong;

set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('siaga.rls_test.user_a'), true),
       set_config('request.jwt.claims', jsonb_build_object(
         'sub', current_setting('siaga.rls_test.user_a'),
         'role', 'authenticated',
         'app_mfa_verified', true
       )::text, true);

do $$
declare
  own_rows integer;
  other_rows integer;
  affected integer;
begin
  select count(*) into own_rows from public.birth_plans where user_id = current_setting('siaga.rls_test.user_a')::uuid;
  select count(*) into other_rows from public.birth_plans where user_id = current_setting('siaga.rls_test.user_b')::uuid;
  if own_rows <> 1 or other_rows <> 0 then raise exception 'RLS SELECT isolation failed for user A'; end if;

  update public.birth_plans set penolong = 'unauthorized-update'
    where user_id = current_setting('siaga.rls_test.user_b')::uuid;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'RLS allowed user A to update user B data'; end if;

  update public.birth_plans set penolong = 'rls-test-a-updated'
    where user_id = current_setting('siaga.rls_test.user_a')::uuid;
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'RLS denied user A access to their own row'; end if;
end $$;

reset role;
delete from public.birth_plans where user_id = current_setting('siaga.rls_test.user_a')::uuid;
delete from public.birth_plans where user_id = current_setting('siaga.rls_test.user_c')::uuid;
set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('siaga.rls_test.user_a'), true),
       set_config('request.jwt.claims', jsonb_build_object(
         'sub', current_setting('siaga.rls_test.user_a'),
         'role', 'authenticated',
         'app_mfa_verified', true
       )::text, true);

do $$
declare
  rejected boolean := false;
  affected integer;
begin
  insert into public.birth_plans (user_id, penolong)
  values (current_setting('siaga.rls_test.user_a')::uuid, 'rls-test-a-inserted');
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'RLS denied user A from inserting their own row'; end if;

  begin
    insert into public.birth_plans (user_id, penolong)
    values (current_setting('siaga.rls_test.user_c')::uuid, 'unauthorized-insert');
  exception when insufficient_privilege then
    rejected := true;
  end;
  if not rejected then raise exception 'RLS allowed user A to insert for user C'; end if;
end $$;

select set_config('request.jwt.claim.sub', current_setting('siaga.rls_test.user_b'), true),
       set_config('request.jwt.claims', jsonb_build_object(
         'sub', current_setting('siaga.rls_test.user_b'),
         'role', 'authenticated',
         'app_mfa_verified', true
       )::text, true);
do $$
declare
  own_rows integer;
  other_rows integer;
begin
  select count(*) into own_rows from public.birth_plans where user_id = current_setting('siaga.rls_test.user_b')::uuid;
  select count(*) into other_rows from public.birth_plans where user_id = current_setting('siaga.rls_test.user_a')::uuid;
  if own_rows <> 1 or other_rows <> 0 then raise exception 'RLS SELECT isolation failed for user B'; end if;
end $$;

reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true),
       set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
declare
  rejected boolean := false;
begin
  begin
    perform 1 from public.birth_plans limit 1;
  exception when insufficient_privilege then
    rejected := true;
  end;
  if not rejected then raise exception 'Anonymous role can read birth plans'; end if;
end $$;

rollback;
