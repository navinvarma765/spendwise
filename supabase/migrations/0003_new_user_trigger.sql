-- When someone signs up, create their profile and default categories.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'full_name', 60), ''));

  insert into public.categories (user_id, name, type, color) values
    (new.id, 'Food',          'expense', '#F97316'),
    (new.id, 'Shopping',      'expense', '#A855F7'),
    (new.id, 'Transport',     'expense', '#3B82F6'),
    (new.id, 'Bills',         'expense', '#EF4444'),
    (new.id, 'Entertainment', 'expense', '#EC4899'),
    (new.id, 'Other',         'expense', '#64748B'),
    (new.id, 'Salary',        'income',  '#22C55E'),
    (new.id, 'Freelance',     'income',  '#14B8A6'),
    (new.id, 'Other',         'income',  '#64748B');

  return new;
end;
$$;

-- Only the trigger should run this function, not API callers.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
