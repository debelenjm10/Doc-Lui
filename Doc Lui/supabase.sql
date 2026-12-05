-- Back up the project before applying this migration to an existing database.
-- It copies legacy appointment fields into the normalized columns, verifies the
-- client/service links, and then removes the duplicate legacy columns. Legacy
-- non-UUID appointment IDs are regenerated; the app reconciles its local cache.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  phone text not null default '',
  address text not null default '',
  username text not null default '',
  normalized_username text not null,
  email text not null,
  role text not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists display_name text not null default '';
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists address text not null default '';
alter table public.profiles add column if not exists username text not null default '';
alter table public.profiles add column if not exists normalized_username text;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists role text not null default 'client';
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

update public.profiles
set
  address = coalesce(address, ''),
  username = coalesce(nullif(username, ''), display_name, ''),
  display_name = coalesce(nullif(display_name, ''), username, ''),
  normalized_username = lower(trim(coalesce(
    nullif(normalized_username, ''),
    nullif(username, ''),
    display_name,
    ''
  ))),
  email = lower(trim(coalesce(email, ''))),
  role = case when role in ('client', 'admin') then role else 'client' end,
  created_at = coalesce(created_at, now()),
  updated_at = coalesce(updated_at, created_at, now());

alter table public.profiles alter column username set not null;
alter table public.profiles alter column normalized_username set not null;
alter table public.profiles alter column email set not null;
alter table public.profiles alter column address set default '';
alter table public.profiles alter column address set not null;
alter table public.profiles alter column role set not null;
alter table public.profiles alter column created_at set not null;
alter table public.profiles alter column updated_at set not null;

create unique index if not exists profiles_normalized_username_unique
  on public.profiles(normalized_username);

do $$
begin
  if not exists (
    select 1 from public.profiles
    where normalized_username = 'doclui2026' and role = 'admin'
  ) then
    raise exception 'Verify and assign the trusted doclui2026 profile as admin before applying this migration.';
  end if;

  update public.profiles
  set role = 'client'
  where role = 'admin' and normalized_username <> 'doclui2026';
end;
$$;

create unique index if not exists profiles_single_admin_unique
  on public.profiles(role)
  where role = 'admin';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('client', 'admin'));
  end if;
end;
$$;

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default '',
  description text not null default '',
  image_path text not null default '',
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.services add column if not exists title text;
alter table public.services add column if not exists category text not null default '';
alter table public.services add column if not exists description text not null default '';
alter table public.services add column if not exists image_path text not null default '';
alter table public.services add column if not exists is_active boolean not null default true;
alter table public.services add column if not exists display_order integer not null default 0;
alter table public.services add column if not exists created_at timestamptz not null default now();
alter table public.services add column if not exists updated_at timestamptz not null default now();

update public.services
set
  category = coalesce(category, ''),
  description = coalesce(description, ''),
  image_path = coalesce(image_path, ''),
  is_active = coalesce(is_active, true),
  display_order = coalesce(display_order, 0),
  created_at = coalesce(created_at, now()),
  updated_at = coalesce(updated_at, created_at, now());

create unique index if not exists services_title_unique
  on public.services(lower(trim(title)));

insert into public.services (title, category, description, image_path, is_active, display_order)
select seed.title, seed.category, seed.description, seed.image_path, true, seed.display_order
from (values
  ('Major and minor surgeries', 'Surgery', 'Safe surgical care for major and minor procedures, with guidance throughout recovery.', 'surgery.jpg', 1),
  ('Pet grooming and pet boarding', 'Grooming & boarding', 'Professional pet grooming and comfortable boarding for dogs and cats.', 'pet-grooming.jpg', 2),
  ('Check-ups and consultation', 'Wellness', 'Physical examinations, health assessment, and personalized veterinary advice.', 'consultation.jpg', 3),
  ('Laboratory, blood test, and ultrasound', 'Diagnostics', 'Laboratory testing, blood tests, and ultrasound imaging to support diagnosis and treatment.', 'ultrasound.jpg', 4)
) as seed(title, category, description, image_path, display_order)
where not exists (
  select 1 from public.services existing
  where lower(trim(existing.title)) = lower(trim(seed.title))
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  owner_name text not null default '',
  owner_phone text not null default '',
  owner_email text not null default '',
  pet_name text not null default '',
  pet_type text not null default '',
  service_id uuid not null references public.services(id) on delete restrict,
  service_name text not null default '',
  appointment_date date not null,
  appointment_time time not null,
  notes text not null default '',
  status text not null default 'Pending',
  admin_message text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.appointments add column if not exists client_id uuid;
alter table public.appointments add column if not exists owner_name text not null default '';
alter table public.appointments add column if not exists owner_phone text not null default '';
alter table public.appointments add column if not exists owner_email text not null default '';
alter table public.appointments add column if not exists pet_name text not null default '';
alter table public.appointments add column if not exists pet_type text not null default '';
alter table public.appointments add column if not exists service_id uuid;
alter table public.appointments add column if not exists service_name text not null default '';
alter table public.appointments add column if not exists appointment_date date;
alter table public.appointments add column if not exists appointment_time time;
alter table public.appointments add column if not exists notes text not null default '';
alter table public.appointments add column if not exists status text not null default 'Pending';
alter table public.appointments add column if not exists admin_message text not null default '';
alter table public.appointments add column if not exists created_at timestamptz not null default now();
alter table public.appointments add column if not exists updated_at timestamptz not null default now();

do $$
declare
  id_type text;
  date_type text;
  time_type text;
begin
  select udt_name into id_type
  from information_schema.columns
  where table_schema = 'public' and table_name = 'appointments' and column_name = 'id';

  if id_type <> 'uuid' then
    if id_type not in ('text', 'varchar', 'bpchar') then
      raise exception 'appointments.id must be UUID or text before migration; found %.', id_type;
    end if;
    alter table public.appointments alter column id drop default;
    update public.appointments
    set id = gen_random_uuid()::text
    where id::text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
    alter table public.appointments alter column id type uuid using id::uuid;
  end if;
  alter table public.appointments alter column id set default gen_random_uuid();

  select data_type into date_type
  from information_schema.columns
  where table_schema = 'public' and table_name = 'appointments' and column_name = 'appointment_date';
  if date_type <> 'date' then
    alter table public.appointments
      alter column appointment_date type date
      using nullif(appointment_date::text, '')::date;
  end if;

  select data_type into time_type
  from information_schema.columns
  where table_schema = 'public' and table_name = 'appointments' and column_name = 'appointment_time';
  if time_type not in ('time without time zone', 'time with time zone') then
    alter table public.appointments
      alter column appointment_time type time
      using nullif(appointment_time::text, '')::time;
  end if;
end;
$$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'phone'
  ) then
    execute $q$
      update public.appointments
      set owner_phone = coalesce(nullif(owner_phone, ''), nullif(phone, ''), '')
    $q$;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'email'
  ) then
    execute $q$
      update public.appointments
      set owner_email = lower(trim(coalesce(nullif(owner_email, ''), email, '')))
    $q$;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'service'
  ) then
    execute $q$
      update public.appointments
      set service_name = coalesce(nullif(service_name, ''), nullif(service, ''), '')
    $q$;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'user_id'
  ) then
    execute $q$
      update public.appointments a
      set client_id = p.id
      from public.profiles p
      where a.client_id is null and a.user_id = p.id
    $q$;
  end if;
end;
$$;

update public.appointments a
set client_id = p.id
from public.profiles p
where a.client_id is null
  and lower(trim(coalesce(a.owner_email, ''))) = lower(trim(p.email));

insert into public.services (title, category, description, image_path, is_active, display_order)
select distinct trim(a.service_name), 'Legacy', 'Imported service; review its catalog details.', '', false, 999
from public.appointments a
where nullif(trim(a.service_name), '') is not null
  and not exists (
    select 1 from public.services s
    where lower(trim(s.title)) = lower(trim(a.service_name))
  );

update public.appointments a
set service_id = s.id,
    service_name = coalesce(nullif(a.service_name, ''), s.title)
from public.services s
where a.service_id is null
  and lower(trim(s.title)) = lower(trim(a.service_name));

update public.appointments a
set service_name = s.title
from public.services s
where a.service_id = s.id
  and nullif(trim(a.service_name), '') is null;

update public.appointments
set
  owner_name = coalesce(owner_name, ''),
  owner_phone = coalesce(owner_phone, ''),
  owner_email = lower(trim(coalesce(owner_email, ''))),
  pet_name = coalesce(pet_name, ''),
  pet_type = coalesce(pet_type, ''),
  notes = coalesce(notes, ''),
  status = coalesce(nullif(status, ''), 'Pending'),
  admin_message = coalesce(admin_message, ''),
  created_at = coalesce(created_at, now()),
  updated_at = coalesce(updated_at, created_at, now());

do $$
begin
  if exists (select 1 from public.appointments where client_id is null) then
    raise exception 'Some appointments could not be linked to profiles. Match their owner_email to a profile before rerunning this SQL.';
  end if;
  if exists (select 1 from public.appointments where service_id is null) then
    raise exception 'Some appointments have no matching service. Set service_name to a catalog title before rerunning this SQL.';
  end if;
  if exists (select 1 from public.appointments where appointment_date is null or appointment_time is null) then
    raise exception 'Some appointments have invalid or missing dates/times. Correct them before rerunning this SQL.';
  end if;
  if exists (
    select 1
    from public.appointments a
    left join public.profiles p on p.id = a.client_id
    where p.id is null
  ) then
    raise exception 'An appointment client_id does not match a profile.';
  end if;
  if exists (
    select 1
    from public.appointments a
    left join public.services s on s.id = a.service_id
    where s.id is null
  ) then
    raise exception 'An appointment service_id does not match a service.';
  end if;
end;
$$;

alter table public.appointments alter column client_id set not null;
alter table public.appointments alter column service_id set not null;
alter table public.appointments alter column service_name set not null;
alter table public.appointments alter column appointment_date set not null;
alter table public.appointments alter column appointment_time set not null;
alter table public.appointments alter column created_at set not null;
alter table public.appointments alter column updated_at set not null;

alter table public.appointments drop constraint if exists appointments_client_id_fkey;
alter table public.appointments
  add constraint appointments_client_id_fkey
  foreign key (client_id) references public.profiles(id) on delete cascade;

alter table public.appointments drop constraint if exists appointments_service_id_fkey;
alter table public.appointments
  add constraint appointments_service_id_fkey
  foreign key (service_id) references public.services(id) on delete restrict;

create index if not exists appointments_client_id_idx
  on public.appointments(client_id);
create index if not exists appointments_service_id_idx
  on public.appointments(service_id);
create index if not exists appointments_created_at_idx
  on public.appointments(created_at desc);

drop policy if exists "Clients read their appointments" on public.appointments;
drop policy if exists "Admins read appointments" on public.appointments;
drop policy if exists "Clients insert appointments" on public.appointments;
drop policy if exists "Clients update appointments" on public.appointments;
drop policy if exists "Admins update appointments" on public.appointments;
drop policy if exists "Admins delete appointments" on public.appointments;
drop policy if exists "Clients read linked appointments" on public.appointments;
drop policy if exists "Admins manage appointments" on public.appointments;
drop policy if exists "Clients create appointments" on public.appointments;
drop policy if exists "Clients update pending appointments" on public.appointments;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'appointments'
  loop
    execute format('drop policy %I on public.appointments', existing_policy.policyname);
  end loop;
end;
$$;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'phone'
  ) then
    alter table public.appointments drop column phone;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'email'
  ) then
    alter table public.appointments drop column email;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'service'
  ) then
    alter table public.appointments drop column service;
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'appointments' and column_name = 'user_id'
  ) then
    alter table public.appointments drop column user_id;
  end if;
end;
$$;

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.appointments enable row level security;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('profiles', 'services')
  loop
    execute format(
      'drop policy %I on %I.%I',
      existing_policy.policyname,
      existing_policy.schemaname,
      existing_policy.tablename
    );
  end loop;
end;
$$;

create policy "Users can read their profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

revoke update on table public.profiles from anon, authenticated;
grant update (address, phone, username, normalized_username, updated_at)
  on table public.profiles to authenticated;

drop policy if exists "Anyone can read active services" on public.services;
drop policy if exists "Anyone can read services" on public.services;
create policy "Anyone can read services"
  on public.services for select
  using (true);

grant select on public.services to anon, authenticated;

create policy "Admins manage services"
  on public.services for all
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

grant insert (title, category, description, image_path, is_active, display_order)
  on public.services to authenticated;
grant update (is_active, updated_at) on public.services to authenticated;
grant delete on public.services to authenticated;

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
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), new.raw_user_meta_data->>'username', ''),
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

create policy "Clients read linked appointments"
  on public.appointments for select
  using (client_id = auth.uid());

create policy "Admins manage appointments"
  on public.appointments for all
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

create policy "Clients create appointments"
  on public.appointments for insert
  with check (client_id = auth.uid());

create policy "Clients update own appointments"
  on public.appointments for update
  using (client_id = auth.uid())
  with check (client_id = auth.uid());
