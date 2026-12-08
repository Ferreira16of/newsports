-- New Sports — auth: user_teams, user_prefs, push_subscriptions.user_id
-- Aplicado via Management API. RLS: usuário autenticado só lê/escreve as
-- próprias linhas (user_id = auth.uid()); service_role bypassa RLS.

-- ============ user_teams (times seguidos pelo usuário) ============
create table if not exists public.user_teams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  team_key text not null,
  team_name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, team_key)
);

-- ============ user_prefs (preferências de notificação) ============
create table if not exists public.user_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  push_enabled boolean not null default true,
  notify_goals boolean not null default true,
  notify_kickoff boolean not null default true,
  notify_news boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ============ push_subscriptions.user_id (vincular inscrição ao login) ============
-- Anônimo continua null; ao deslogar/excluir a conta, vira null (set null).
alter table public.push_subscriptions
  add column if not exists user_id uuid references auth.users (id) on delete set null;
create index if not exists push_subscriptions_user_id_idx on public.push_subscriptions (user_id);

-- ============ RLS: só as próprias linhas ============
alter table public.user_teams enable row level security;
alter table public.user_prefs enable row level security;

drop policy if exists "own user_teams" on public.user_teams;
create policy "own user_teams" on public.user_teams
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own user_prefs" on public.user_prefs;
create policy "own user_prefs" on public.user_prefs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- push_subscriptions: sem policies (só service_role, que bypassa RLS) — inalterado.
