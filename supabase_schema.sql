-- ============================================================
-- GPS Bom Pastor — Schema do Supabase
-- Cole este arquivo inteiro no SQL Editor do Supabase e execute (Run).
-- ============================================================

-- Extensão para gerar UUIDs
create extension if not exists "pgcrypto";

-- ---------- GRUPOS (células / GPS) ----------
create table if not exists public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  password    text not null,
  created_at  timestamptz not null default now()
);

-- ---------- DISCUSSÕES (a da semana + histórico) ----------
-- title é um JSON { pt, en, es }; sections é um array JSON de seções.
create table if not exists public.discussions (
  id              uuid primary key default gen_random_uuid(),
  title           jsonb not null default '{"pt":"","en":"","es":""}',
  base_reference  text default '',
  sections        jsonb not null default '[]',
  status          text not null default 'draft',  -- 'draft' | 'published'
  week_of         date not null default current_date,
  created_at      timestamptz not null default now()
);

-- ---------- SENHA DO ADMIN GERAL ----------
-- Guardamos a senha do admin numa linha de config.
create table if not exists public.app_config (
  key    text primary key,
  value  text not null
);

-- Senha inicial do admin: "bompastor" (troque depois!)
insert into public.app_config (key, value)
values ('admin_password', 'bompastor')
on conflict (key) do nothing;

-- ============================================================
-- DADOS DE EXEMPLO (opcional — apague se não quiser)
-- ============================================================
insert into public.groups (name, password) values
  ('Louver Jovens', '1234'),
  ('Dare Família', '1234'),
  ('Marrieny Família', '1234'),
  ('GPS Online', '1234')
on conflict do nothing;

-- ============================================================
-- REALTIME — habilita broadcast/presence (usado pela sala ao vivo)
-- O app usa canais de broadcast, que já funcionam por padrão.
-- Garantir que a publicação realtime exista:
-- ============================================================
-- (Broadcast e Presence não exigem tabelas na publicação.)

-- ============================================================
-- RLS (Row Level Security)
-- Para um app de igreja simples, deixamos leitura/escrita abertas via anon key.
-- Se quiser endurecer depois, ajuste as policies abaixo.
-- ============================================================
alter table public.groups       enable row level security;
alter table public.discussions  enable row level security;
alter table public.app_config   enable row level security;

-- Políticas permissivas (anon pode tudo). Ajuste conforme necessidade.
drop policy if exists "groups_all" on public.groups;
create policy "groups_all" on public.groups
  for all using (true) with check (true);

drop policy if exists "discussions_all" on public.discussions;
create policy "discussions_all" on public.discussions
  for all using (true) with check (true);

drop policy if exists "config_read" on public.app_config;
create policy "config_read" on public.app_config
  for select using (true);

-- ============================================================
-- Pronto! Agora copie sua URL e a anon key em Project Settings > API
-- para o arquivo .env do projeto.
-- ============================================================
