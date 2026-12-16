-- =========================================================
-- BLUE WHALE CASINO — MIGRATION 11
-- Backend Details
-- =========================================================

create table if not exists public.backend_details (
  id uuid primary key default gen_random_uuid(),
  platform_name text not null,
  backend_id text not null,
  backend_password text not null,
  backend_link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.backend_details enable row level security;

-- ---------------------------------------------------------
-- ADMIN — full access
-- ---------------------------------------------------------

drop policy if exists "backend_details_admin_manage"
on public.backend_details;

create policy "backend_details_admin_manage"
on public.backend_details
for all
using (public.is_admin())
with check (public.is_admin());

-- ---------------------------------------------------------
-- SUB-AGENTS — view
-- ---------------------------------------------------------

drop policy if exists "backend_details_subagent_select"
on public.backend_details;

create policy "backend_details_subagent_select"
on public.backend_details
for select
using (
  public.has_sub_agent_permission('manage_backend_details')
);

-- ---------------------------------------------------------
-- SUB-AGENTS — add
-- ---------------------------------------------------------

drop policy if exists "backend_details_subagent_insert"
on public.backend_details;

create policy "backend_details_subagent_insert"
on public.backend_details
for insert
with check (
  public.has_sub_agent_permission('manage_backend_details')
);

-- ---------------------------------------------------------
-- SUB-AGENTS — edit
-- ---------------------------------------------------------

drop policy if exists "backend_details_subagent_update"
on public.backend_details;

create policy "backend_details_subagent_update"
on public.backend_details
for update
using (
  public.has_sub_agent_permission('manage_backend_details')
)
with check (
  public.has_sub_agent_permission('manage_backend_details')
);

-- ---------------------------------------------------------
-- UPDATED_AT
-- ---------------------------------------------------------

drop trigger if exists set_backend_details_updated_at
on public.backend_details;

create trigger set_backend_details_updated_at
before update on public.backend_details
for each row
execute function public.set_updated_at();