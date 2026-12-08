alter table public.portfolios
  add column if not exists is_published boolean not null default false;

drop policy if exists "Anyone can view published portfolios" on public.portfolios;
create policy "Anyone can view published portfolios"
  on public.portfolios
  for select
  using (is_published = true);

notify pgrst, 'reload schema';
