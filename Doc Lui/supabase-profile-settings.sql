-- Run this idempotent migration in the Supabase SQL Editor for an existing project.
begin;

alter table public.profiles
  add column if not exists address text not null default '',
  add column if not exists phone text not null default '',
  add column if not exists username text not null default '',
  add column if not exists normalized_username text,
  add column if not exists email text;

update public.profiles p
set
  address = coalesce(p.address, ''),
  username = coalesce(
    nullif(p.username, ''),
    nullif(u.raw_user_meta_data->>'username', ''),
    nullif(p.display_name, ''),
    'user-' || p.id::text
  ),
  normalized_username = lower(trim(coalesce(
    nullif(p.normalized_username, ''),
    nullif(p.username, ''),
    nullif(u.raw_user_meta_data->>'username', ''),
    nullif(p.display_name, ''),
    'user-' || p.id::text
  ))),
  email = lower(trim(coalesce(nullif(u.email, ''), p.email, '')))
from auth.users u
where p.id = u.id;

alter table public.profiles
  alter column address set default '',
  alter column address set not null,
  alter column normalized_username set default '',
  alter column normalized_username set not null,
  alter column email set default '',
  alter column email set not null;

create unique index if not exists profiles_normalized_username_unique
  on public.profiles(normalized_username);

alter table public.profiles enable row level security;

drop policy if exists "Users can read their profile" on public.profiles;
create policy "Users can read their profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

revoke update on table public.profiles from anon, authenticated;
grant update (address, phone, username, normalized_username, updated_at)
  on table public.profiles to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (
    id, display_name, phone, address, username, normalized_username, email, role
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'username', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'address', ''),
    coalesce(new.raw_user_meta_data->>'username', ''),
    lower(trim(coalesce(new.raw_user_meta_data->>'username', ''))),
    lower(trim(coalesce(new.email, ''))),
    'client'
  )
  on conflict (id) do update
  set
    display_name = coalesce(nullif(profiles.display_name, ''), excluded.display_name),
    phone = coalesce(nullif(profiles.phone, ''), excluded.phone),
    address = coalesce(nullif(profiles.address, ''), excluded.address),
    username = coalesce(nullif(profiles.username, ''), excluded.username),
    normalized_username = coalesce(nullif(profiles.normalized_username, ''), excluded.normalized_username),
    email = excluded.email,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.handle_auth_user_email_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.profiles
  set email = lower(trim(coalesce(new.email, ''))),
      updated_at = now()
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute procedure public.handle_auth_user_email_update();

create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select nullif(lower(trim(coalesce(p_username, ''))), '') is not null
    and not exists (
      select 1
      from public.profiles
      where normalized_username = lower(trim(coalesce(p_username, '')))
    );
$$;

revoke all on function public.is_username_available(text) from public, anon, authenticated;
grant execute on function public.is_username_available(text) to anon, authenticated;

commit;
