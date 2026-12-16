-- =========================================================
-- BLUE WHALE CASINO — SUB AGENTS (ADMIN MANAGEMENT ONLY)
-- Run after 04_admin_notifications.sql
--
-- This creates the data model and admin CRUD surface for managing
-- AI sub-agent definitions (name, description, instructions/system
-- prompt, enabled flag). It does NOT wire up any AI provider — no
-- sub-agent instructions are ever sent anywhere or executed. See the
-- project README for what remains to connect a real AI provider.
-- =========================================================

create table if not exists public.sub_agents (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  instructions text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sub_agents_enabled on public.sub_agents (enabled);

drop trigger if exists trg_sub_agents_updated_at on public.sub_agents;
create trigger trg_sub_agents_updated_at before update on public.sub_agents
  for each row execute function public.set_updated_at();

alter table public.sub_agents enable row level security;

-- Only admins may read or write sub-agents. Normal customers get no
-- access at all — not even read access — since this is purely an
-- internal admin configuration surface.
drop policy if exists "sub_agents_admin_only" on public.sub_agents;
create policy "sub_agents_admin_only" on public.sub_agents
  for all using (public.is_admin()) with check (public.is_admin());
