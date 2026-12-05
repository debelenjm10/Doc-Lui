drop policy if exists "Anyone can read active services" on public.services;
drop policy if exists "Anyone can read services" on public.services;

create policy "Anyone can read services"
  on public.services for select
  using (true);

grant select on public.services to anon, authenticated;
grant insert (title, category, description, image_path, is_active, display_order)
  on public.services to authenticated;
grant update (is_active, updated_at) on public.services to authenticated;
grant delete on public.services to authenticated;
