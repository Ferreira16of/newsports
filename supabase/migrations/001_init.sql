-- New Sports — schema inicial (Supabase Postgres)
-- Aplicado via Management API. RLS: leitura pública, escrita só service_role.

create extension if not exists pgcrypto;

-- ============ articles (matérias) ============
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  content text not null,
  image_url text not null default '',
  author_name text not null default 'Redação New Sports',
  author_role text not null default 'Jornalista esportivo',
  category text not null default 'Geral',
  tags text[] not null default '{}',
  status text not null default 'published' check (status in ('draft', 'published')),
  featured boolean not null default false,
  views integer not null default 0,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists articles_published_idx on public.articles (published_at desc) where status = 'published';
create index if not exists articles_category_idx on public.articles (category);
create index if not exists articles_featured_idx on public.articles (featured) where status = 'published';

-- ============ notes (notas rápidas) ============
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  image_url text,
  category text not null default 'URGENTE',
  author_name text not null default 'Redação New Sports',
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists notes_published_idx on public.notes (published_at desc);

-- ============ matches (partidas) ============
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  external_id text not null unique,
  source text not null default 'sofascore' check (source in ('sofascore', 'espn')),
  home_team jsonb not null default '{}'::jsonb,
  away_team jsonb not null default '{}'::jsonb,
  competition jsonb not null default '{}'::jsonb,
  start_time timestamptz,
  status text not null default 'notstarted',
  status_text text not null default 'Agendado',
  minute text,
  home_score integer,
  away_score integer,
  venue text,
  last_checked timestamptz,
  last_updated timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists matches_status_idx on public.matches (status);
create index if not exists matches_start_idx on public.matches (start_time);
create index if not exists matches_updated_idx on public.matches (last_updated desc);

-- ============ match_events (incidentes: gol, cartão, substituição) ============
create table if not exists public.match_events (
  id uuid primary key default gen_random_uuid(),
  external_event_id text not null,
  match_id uuid not null references public.matches (id) on delete cascade,
  type text not null,
  minute integer not null default 0,
  player text,
  team text,
  description text not null default '',
  created_at timestamptz not null default now(),
  unique (match_id, external_event_id)
);
create index if not exists match_events_match_idx on public.match_events (match_id, minute);

-- ============ push_subscriptions (Web Push) ============
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  prefs jsonb not null default '{}'::jsonb,
  followed_matches text[] not null default '{}',
  followed_teams text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ============ notifications (registro de notificações enviadas) ============
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  message text not null,
  match_id text,
  article_id uuid references public.articles (id) on delete set null,
  dedupe_key text unique,
  sent boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_created_idx on public.notifications (created_at desc);

-- ============ RLS: leitura pública, escrita só service_role ============
alter table public.articles enable row level security;
alter table public.notes enable row level security;
alter table public.matches enable row level security;
alter table public.match_events enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "public read published articles" on public.articles;
create policy "public read published articles" on public.articles
  for select using (status = 'published');

drop policy if exists "public read notes" on public.notes;
create policy "public read notes" on public.notes
  for select using (true);

drop policy if exists "public read matches" on public.matches;
create policy "public read matches" on public.matches
  for select using (true);

drop policy if exists "public read match_events" on public.match_events;
create policy "public read match_events" on public.match_events
  for select using (true);

drop policy if exists "public read notifications" on public.notifications;
create policy "public read notifications" on public.notifications
  for select using (true);
-- push_subscriptions: sem leitura pública; só service_role (bypassa RLS).
