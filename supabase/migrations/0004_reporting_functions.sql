-- Totals for the dashboard. They run as the logged-in user, so RLS still applies.

create or replace function public.get_balance()
returns numeric
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(sum(case when type = 'income' then amount else -amount end), 0)
  from public.transactions
  where user_id = (select auth.uid());
$$;

create or replace function public.monthly_totals(p_from date, p_to date)
returns table (month date, income numeric, expense numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select date_trunc('month', transaction_date::timestamp)::date as month,
         coalesce(sum(amount) filter (where type = 'income'), 0)  as income,
         coalesce(sum(amount) filter (where type = 'expense'), 0) as expense
  from public.transactions
  where user_id = (select auth.uid())
    and transaction_date between p_from and p_to
  group by 1
  order by 1;
$$;

create or replace function public.category_totals(p_from date, p_to date)
returns table (category_id uuid, name text, color text, total numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select c.id,
         coalesce(c.name, 'Uncategorised'),
         coalesce(c.color, '#64748B'),
         sum(t.amount)
  from public.transactions t
  left join public.categories c on c.id = t.category_id
  where t.user_id = (select auth.uid())
    and t.type = 'expense'
    and t.transaction_date between p_from and p_to
  group by c.id, c.name, c.color
  order by sum(t.amount) desc;
$$;

revoke execute on function public.get_balance() from public, anon;
revoke execute on function public.monthly_totals(date, date) from public, anon;
revoke execute on function public.category_totals(date, date) from public, anon;
grant execute on function public.get_balance() to authenticated;
grant execute on function public.monthly_totals(date, date) to authenticated;
grant execute on function public.category_totals(date, date) to authenticated;
