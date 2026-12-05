create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  purpose text not null default '',
  image_path text not null default '',
  availability text not null default 'available'
    check (availability in ('available', 'out_of_stock')),
  display_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.medicines add column if not exists image_path text not null default '';

create unique index if not exists medicines_name_unique
  on public.medicines (lower(trim(name)));

insert into public.medicines (name, purpose, availability, display_order)
select seed.name, seed.purpose, 'available', seed.display_order
from (values
  ('Amoxicillin-clavulanate', 'A veterinarian-prescribed antibiotic used for certain bacterial infections.', 1),
  ('Meloxicam', 'A veterinarian-prescribed anti-inflammatory medicine used to help manage pain and inflammation.', 2),
  ('Gabapentin', 'A prescription medicine veterinarians may use as part of pain management or for specific nerve-related conditions.', 3),
  ('Prednisolone', 'A corticosteroid veterinarians may prescribe for selected inflammatory, allergic, or immune-related conditions.', 4),
  ('Pyrantel pamoate', 'An antiparasitic medicine used to treat certain intestinal roundworms and hookworms.', 5),
  ('Praziquantel', 'An antiparasitic medicine used to treat tapeworm infections.', 6)
) as seed(name, purpose, display_order)
where not exists (
  select 1
  from public.medicines existing
  where lower(trim(existing.name)) = lower(trim(seed.name))
);

alter table public.medicines enable row level security;

create or replace function public.current_user_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'admin'
  );
$$;

revoke all on function public.current_user_is_admin() from public, anon;
grant execute on function public.current_user_is_admin() to authenticated;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'medicines'
  loop
    execute format('drop policy %I on public.medicines', existing_policy.policyname);
  end loop;
end;
$$;

create policy "Anyone can read medicines"
  on public.medicines for select
  using (true);

create policy "Admins insert medicines"
  on public.medicines for insert
  to authenticated
  with check (public.current_user_is_admin());

create policy "Admins update medicines"
  on public.medicines for update
  to authenticated
  using (public.current_user_is_admin())
  with check (public.current_user_is_admin());

create policy "Admins delete medicines"
  on public.medicines for delete
  to authenticated
  using (public.current_user_is_admin());

grant select on public.medicines to anon, authenticated;
grant insert (name, purpose, image_path, availability, display_order) on public.medicines to authenticated;
grant update (availability, image_path, updated_at) on public.medicines to authenticated;
grant delete on public.medicines to authenticated;
