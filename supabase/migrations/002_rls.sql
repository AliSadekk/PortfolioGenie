alter table public.portfolios enable row level security;

drop policy if exists "Users can view their own portfolios" on public.portfolios;
create policy "Users can view their own portfolios"
  on public.portfolios
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own portfolios" on public.portfolios;
create policy "Users can create their own portfolios"
  on public.portfolios
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own portfolios" on public.portfolios;
create policy "Users can update their own portfolios"
  on public.portfolios
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own portfolios" on public.portfolios;
create policy "Users can delete their own portfolios"
  on public.portfolios
  for delete
  using (auth.uid() = user_id);
