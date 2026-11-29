create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  normalized_username text not null unique,
  email text not null,
  role text not null check (role in ('client', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists normalized_username text;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists role text;
alter table public.profiles add column if not exists created_at timestamptz default now();

update public.profiles
set
  username = coalesce(username, ''),
  normalized_username = lower(trim(coalesce(normalized_username, username, ''))),
  email = lower(trim(coalesce(email, ''))),
  role = coalesce(role, 'client'),
  created_at = coalesce(created_at, now());

alter table public.profiles alter column username set not null;
alter table public.profiles alter column normalized_username set not null;
alter table public.profiles alter column email set not null;
alter table public.profiles alter column role set not null;
alter table public.profiles alter column created_at set not null;

create unique index if not exists profiles_normalized_username_unique
  on public.profiles(normalized_username);

alter table public.profiles enable row level security;

drop policy if exists "Users can read their profile" on public.profiles;
create policy "Users can read their profile"
  on public.profiles for select
  using (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, normalized_username, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', ''),
    lower(trim(coalesce(new.raw_user_meta_data->>'username', ''))),
    lower(trim(coalesce(new.email, ''))),
    coalesce(new.raw_user_meta_data->>'role', 'client')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

drop function if exists public.resolve_login_email(text, text);

create or replace function public.resolve_login_email(p_login_identifier text, p_account_role text)
returns text
language sql
security definer
set search_path = public
as $$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.normalized_username = lower(trim(p_login_identifier))
    and p.role = p_account_role
  limit 1;
$$;

grant execute on function public.resolve_login_email(text, text) to anon, authenticated;

create table if not exists public.appointments (
  id text primary key,
  owner_name text not null default '',
  phone text not null default '',
  email text not null default '',
  pet_name text not null default '',
  pet_type text not null default '',
  service text not null default '',
  appointment_date text not null default '',
  appointment_time text not null default '',
  notes text not null default '',
  status text not null default 'Pending',
  admin_message text not null default '',
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null
);

alter table public.appointments add column if not exists owner_name text not null default '';
alter table public.appointments add column if not exists phone text not null default '';
alter table public.appointments add column if not exists email text not null default '';
alter table public.appointments add column if not exists pet_name text not null default '';
alter table public.appointments add column if not exists pet_type text not null default '';
alter table public.appointments add column if not exists service text not null default '';
alter table public.appointments add column if not exists appointment_date text not null default '';
alter table public.appointments add column if not exists appointment_time text not null default '';
alter table public.appointments add column if not exists notes text not null default '';
alter table public.appointments add column if not exists status text not null default 'Pending';
alter table public.appointments add column if not exists admin_message text not null default '';
alter table public.appointments add column if not exists created_at timestamptz not null default now();
alter table public.appointments add column if not exists user_id uuid references auth.users(id) on delete set null;

alter table public.appointments enable row level security;

drop policy if exists "Clients read their appointments" on public.appointments;
create policy "Clients read their appointments"
  on public.appointments for select
  using (
    lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  );

drop policy if exists "Admins read appointments" on public.appointments;
create policy "Admins read appointments"
  on public.appointments for select
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

drop policy if exists "Clients insert appointments" on public.appointments;
create policy "Clients insert appointments"
  on public.appointments for insert
  with check (auth.uid() is not null);

drop policy if exists "Clients update appointments" on public.appointments;
create policy "Clients update appointments"
  on public.appointments for update
  using (
    lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  );

drop policy if exists "Admins update appointments" on public.appointments;
create policy "Admins update appointments"
  on public.appointments for update
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

drop policy if exists "Admins delete appointments" on public.appointments;
create policy "Admins delete appointments"
  on public.appointments for delete
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );
