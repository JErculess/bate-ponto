-- Preparação para sincronização futura. Não é executado pelo aplicativo.
-- Executar apenas em um projeto Supabase escolhido pelo proprietário.
create table public.work_config_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  client_id text not null,
  effective_from date not null,
  created_at timestamptz not null default now(),
  salary_cents bigint not null check (salary_cents > 0),
  weekly_minutes integer not null check (weekly_minutes between 1 and 2640),
  monthly_divisor_minutes integer not null check (monthly_divisor_minutes > 0),
  overtime_basis_points integer not null check (overtime_basis_points >= 5000),
  start_time time not null,
  lunch_start time not null,
  lunch_end time not null,
  end_time time not null,
  saturday_compensation text not null check (saturday_compensation in ('unknown', 'yes', 'no')),
  rule_version text not null default 'preview-1',
  unique (user_id, client_id),
  check (start_time < lunch_start and lunch_start < lunch_end and lunch_end < end_time)
);
alter table public.work_config_versions enable row level security;
create policy "read own versions" on public.work_config_versions for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own versions" on public.work_config_versions for insert to authenticated with check ((select auth.uid()) = user_id);
-- Versões imutáveis: nenhuma política para update/delete.
