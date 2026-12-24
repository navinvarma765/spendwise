-- SpendWise database self-test.
-- Run it in the Supabase SQL Editor AFTER the six migrations.
-- It creates two throwaway users, checks that data is isolated between them, that
-- constraints and the reporting functions behave, then ROLLS BACK. Nothing is kept.
-- Success: the last result shows "ALL TESTS PASSED". Any failure stops with a "FAIL:" message.

begin;

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-a@example.test', '{"full_name":"Test A"}', now(), now()),
  ('bbbbbbbb-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-b@example.test', '{"full_name":"Test B"}', now(), now()),
  -- a social-login user: the provider sends "name" instead of "full_name"
  ('cccccccc-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'selftest-c@example.test', '{"name":"Social User"}', now(), now());

-- 1. Signup trigger created a profile and 9 default categories for each user
do $$
declare n int;
begin
  select count(*) into n from public.profiles where id in ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002');
  if n <> 2 then raise exception 'FAIL: signup trigger did not create both profiles (got %)', n; end if;
  select count(*) into n from public.categories where user_id = 'aaaaaaaa-0000-0000-0000-000000000001';
  if n <> 9 then raise exception 'FAIL: expected 9 default categories for user A, got %', n; end if;
  if (select full_name from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001') <> 'Test A' then
    raise exception 'FAIL: full_name from signup metadata was not copied to the profile';
  end if;
  if (select full_name from public.profiles where id = 'cccccccc-0000-0000-0000-000000000003') <> 'Social User' then
    raise exception 'FAIL: social-login name was not copied to the profile';
  end if;
end $$;

create temp table t_ids as
  select (select id from public.categories where user_id = 'aaaaaaaa-0000-0000-0000-000000000001' and name = 'Food' and type = 'expense') as a_food;
grant select on t_ids to authenticated;

-- ===== Act as user A =====
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true),
       set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', true);
set local role authenticated;

insert into public.transactions (user_id, category_id, title, amount, type, transaction_date) values
  ('aaaaaaaa-0000-0000-0000-000000000001', (select id from public.categories where name = 'Salary' and type = 'income'), 'Salary', 85000, 'income', '2026-12-01'),
  ('aaaaaaaa-0000-0000-0000-000000000001', (select id from public.categories where name = 'Food' and type = 'expense'),   'Lunch',   600,   'expense', '2026-12-02'),
  ('aaaaaaaa-0000-0000-0000-000000000001', (select id from public.categories where name = 'Food' and type = 'expense'),   'Dinner',  400,   'expense', '2026-12-02'),
  ('aaaaaaaa-0000-0000-0000-000000000001', null,                                                                           'Misc',    50.50, 'expense', '2026-12-05'),
  ('aaaaaaaa-0000-0000-0000-000000000001', (select id from public.categories where name = 'Food' and type = 'expense'),   'Old food', 1000, 'expense', '2026-11-10');
insert into public.budgets (user_id, category_id, amount, month)
  values ('aaaaaaaa-0000-0000-0000-000000000001', (select id from public.categories where name = 'Food' and type = 'expense'), 2000, '2026-12-01');

-- 2. Reporting functions return correct numbers
do $$
declare r record;
begin
  if public.get_balance() <> 82949.50 then raise exception 'FAIL: get_balance expected 82949.50, got %', public.get_balance(); end if;

  select * into r from public.monthly_totals('2026-11-01', '2026-12-31') where month = '2026-12-01';
  if r.income <> 85000 or r.expense <> 1050.50 then raise exception 'FAIL: monthly_totals December wrong: % / %', r.income, r.expense; end if;
  select * into r from public.monthly_totals('2026-11-01', '2026-12-31') where month = '2026-11-01';
  if r.income <> 0 or r.expense <> 1000 then raise exception 'FAIL: monthly_totals November wrong'; end if;

  select * into r from public.category_totals('2026-12-01', '2026-12-31') where name = 'Food';
  if r.total <> 1000 then raise exception 'FAIL: category_totals Food expected 1000, got %', r.total; end if;
  select * into r from public.category_totals('2026-12-01', '2026-12-31') where name = 'Uncategorised';
  if r.total <> 50.50 then raise exception 'FAIL: category_totals Uncategorised expected 50.50'; end if;

  select * into r from public.daily_totals('2026-12-01', '2026-12-31') where day = '2026-12-02';
  if r.expense <> 1000 then raise exception 'FAIL: daily_totals for Dec 2 expected 1000'; end if;

  select * into r from public.category_monthly_totals('2026-11-01', '2026-12-31') where name = 'Food' and month = '2026-11-01';
  if r.total <> 1000 then raise exception 'FAIL: category_monthly_totals Food in November expected 1000'; end if;
end $$;

-- 3. Constraints
do $$
begin
  begin
    insert into public.transactions (user_id, title, amount, type) values ('aaaaaaaa-0000-0000-0000-000000000001', 'bad', 0, 'expense');
    raise exception 'FAIL: amount 0 was accepted';
  exception when check_violation then null; end;

  begin
    insert into public.transactions (user_id, title, amount, type) values ('aaaaaaaa-0000-0000-0000-000000000001', 'bad', 5, 'transfer');
    raise exception 'FAIL: invalid type was accepted';
  exception when check_violation then null; end;

  begin
    insert into public.budgets (user_id, category_id, amount, month)
      values ('aaaaaaaa-0000-0000-0000-000000000001', (select a_food from t_ids), 500, '2026-12-01');
    raise exception 'FAIL: duplicate budget for same category and month was accepted';
  exception when unique_violation then null; end;

  begin
    insert into public.budgets (user_id, category_id, amount, month)
      values ('aaaaaaaa-0000-0000-0000-000000000001', (select a_food from t_ids), 500, '2026-10-15');
    raise exception 'FAIL: budget month not on the 1st was accepted';
  exception when check_violation then null; end;

  begin
    insert into public.categories (user_id, name, type) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Food', 'expense');
    raise exception 'FAIL: duplicate category name was accepted';
  exception when unique_violation then null; end;

  begin
    insert into public.categories (user_id, name, type, color) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Odd', 'expense', 'red');
    raise exception 'FAIL: invalid color was accepted';
  exception when check_violation then null; end;
end $$;

-- ===== Switch to user B =====
reset role;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true),
       set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', true);
set local role authenticated;

-- 4. Isolation: B sees none of A's data and cannot change it
do $$
declare n int;
begin
  select count(*) into n from public.transactions;
  if n <> 0 then raise exception 'FAIL: user B can see % of user A transactions', n; end if;
  select count(*) into n from public.budgets;
  if n <> 0 then raise exception 'FAIL: user B can see user A budgets'; end if;
  select count(*) into n from public.categories;
  if n <> 9 then raise exception 'FAIL: user B should see only their own 9 categories, saw %', n; end if;
  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'FAIL: user B should see only their own profile, saw %', n; end if;

  if public.get_balance() <> 0 then raise exception 'FAIL: get_balance leaks data to user B'; end if;
  if exists (select 1 from public.monthly_totals('2026-01-01', '2026-12-31')) then raise exception 'FAIL: monthly_totals leaks data to user B'; end if;
  if exists (select 1 from public.category_totals('2026-01-01', '2026-12-31')) then raise exception 'FAIL: category_totals leaks data to user B'; end if;
  if exists (select 1 from public.daily_totals('2026-01-01', '2026-12-31')) then raise exception 'FAIL: daily_totals leaks data to user B'; end if;
  if exists (select 1 from public.category_monthly_totals('2026-01-01', '2026-12-31')) then raise exception 'FAIL: category_monthly_totals leaks data to user B'; end if;

  update public.transactions set title = 'pwned';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: user B updated % of user A transactions', n; end if;
  delete from public.transactions;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: user B deleted user A transactions'; end if;
  update public.profiles set full_name = 'pwned' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: user B changed user A profile'; end if;
  update public.budgets set amount = 1;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: user B changed user A budgets'; end if;
end $$;

-- 5. B cannot write rows that belong to A, or point at A's categories
do $$
begin
  begin
    insert into public.transactions (user_id, title, amount, type) values ('aaaaaaaa-0000-0000-0000-000000000001', 'hack', 1, 'expense');
    raise exception 'FAIL: user B inserted a transaction as user A';
  exception when insufficient_privilege then null; end;

  begin
    insert into public.transactions (user_id, category_id, title, amount, type)
      values ('bbbbbbbb-0000-0000-0000-000000000002', (select a_food from t_ids), 'steal', 1, 'expense');
    raise exception 'FAIL: user B attached a transaction to user A category';
  exception when insufficient_privilege then null; end;

  begin
    insert into public.budgets (user_id, category_id, amount, month)
      values ('bbbbbbbb-0000-0000-0000-000000000002', (select a_food from t_ids), 100, '2026-12-01');
    raise exception 'FAIL: user B created a budget on user A category';
  exception when insufficient_privilege then null; end;

  begin
    insert into public.categories (user_id, name, type) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Injected', 'expense');
    raise exception 'FAIL: user B created a category for user A';
  exception when insufficient_privilege then null; end;
end $$;

-- ===== Back to user A: deleting a category keeps transactions, removes its budgets =====
reset role;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true),
       set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', true);
set local role authenticated;

delete from public.categories where id = (select a_food from t_ids);

do $$
declare n int;
begin
  select count(*) into n from public.transactions where title in ('Lunch', 'Dinner', 'Old food') and category_id is null;
  if n <> 3 then raise exception 'FAIL: transactions should be kept as Uncategorised after deleting their category (got %)', n; end if;
  select count(*) into n from public.budgets;
  if n <> 0 then raise exception 'FAIL: budgets of a deleted category should be removed (got %)', n; end if;
end $$;

-- ===== Logged-out visitors (anon) get nothing =====
reset role;
set local role anon;

do $$
declare n int;
begin
  select count(*) into n from public.transactions;
  if n <> 0 then raise exception 'FAIL: anon can read transactions'; end if;
  begin
    perform public.get_balance();
    raise exception 'FAIL: anon can call get_balance';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
select 'ALL TESTS PASSED' as result;
rollback;
