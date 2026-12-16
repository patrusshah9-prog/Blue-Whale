-- =========================================================
-- BLUE WHALE CASINO — MAJOR UPDATE
-- Run after 05_sub_agents.sql, in order. Every statement is additive
-- and safe to re-run (uses "if not exists" / "or replace" / drop-then-
-- create-policy patterns already used elsewhere in this project).
--
-- This file does NOT touch existing customer data, does NOT drop any
-- table, and does NOT change existing RLS policies on profiles,
-- products, payment_methods, submissions, submission_items,
-- request_methods, requests, request_rules.
-- =========================================================


-- =========================================================
-- PART 1 — SUB-AGENT AUTHENTICATION + PERMISSIONS
-- =========================================================

-- Link each sub-agent to a real Supabase Auth account. `email` is kept
-- as a convenience display copy — auth.users remains the source of
-- truth for login. `permissions` is a simple text array of permission
-- keys (e.g. 'manage_offers'), checked both in RLS (see below) and in
-- application code.
alter table public.sub_agents
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;

alter table public.sub_agents
  add column if not exists email text;

alter table public.sub_agents
  add column if not exists permissions text[] not null default '{}';

-- ---------------------------------------------------------
-- Sub-agent accounts must NOT get a customer `profiles` row. The
-- existing handle_new_user() trigger (01_schema.sql) creates a
-- 'customer' profile for every new auth.users row. We extend it
-- (CREATE OR REPLACE — same function, same trigger) to skip that for
-- accounts created with user_metadata.account_type = 'sub_agent',
-- which is exactly how the admin-create-sub-agent API route creates
-- them (see src/app/api/admin/sub-agents/route.ts).
-- ---------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
declare
  base_username text;
  final_username text;
  suffix int := 0;
begin
  if new.raw_user_meta_data ->> 'account_type' = 'sub_agent' then
    return new;
  end if;

  base_username := coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(new.email, '@', 1)
  );
  final_username := base_username;

  while exists (select 1 from public.profiles where username = final_username) loop
    suffix := suffix + 1;
    final_username := base_username || suffix::text;
  end loop;

  insert into public.profiles (user_id, username, display_name, role)
  values (new.id, final_username, coalesce(new.raw_user_meta_data ->> 'display_name', base_username), 'customer');

  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- ---------------------------------------------------------
-- Sub-agents may read ONLY their own record. The existing
-- "sub_agents_admin_only" policy (05_sub_agents.sql, `for all`)
-- already grants admins full CRUD and is untouched. Postgres RLS
-- policies are OR'd together per command, so adding this SELECT-only
-- policy simply grants an additional narrow read path — it does not
-- weaken the admin policy or grant sub-agents insert/update/delete.
-- ---------------------------------------------------------
drop policy if exists "sub_agents_self_select" on public.sub_agents;
create policy "sub_agents_self_select" on public.sub_agents
  for select using (auth_user_id = auth.uid());

-- ---------------------------------------------------------
-- Helper: does the CURRENT authenticated user (customer, admin, or
-- sub-agent) hold a given sub-agent permission? Admins implicitly
-- pass every permission check (they already have full access via
-- their own admin-only policies elsewhere). SECURITY DEFINER + STABLE
-- so it can be used cheaply inside RLS policies.
-- ---------------------------------------------------------
create or replace function public.has_sub_agent_permission(perm text)
returns boolean as $$
  select
    public.is_admin()
    or exists (
      select 1 from public.sub_agents sa
      where sa.auth_user_id = auth.uid()
        and sa.enabled = true
        and perm = any(sa.permissions)
    );
$$ language sql stable security definer set search_path = public;


-- =========================================================
-- PART 2 — OFFERS
-- =========================================================

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  offer_type text,
  enabled boolean not null default true,
  display_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_offers_enabled_order on public.offers (enabled, display_order);

drop trigger if exists trg_offers_updated_at on public.offers;
create trigger trg_offers_updated_at before update on public.offers
  for each row execute function public.set_updated_at();

alter table public.offers enable row level security;

drop policy if exists "offers_select_enabled_or_privileged" on public.offers;
create policy "offers_select_enabled_or_privileged" on public.offers
  for select using (enabled = true or public.is_admin() or public.has_sub_agent_permission('manage_offers'));

drop policy if exists "offers_admin_write" on public.offers;
create policy "offers_admin_write" on public.offers
  for all using (public.is_admin()) with check (public.is_admin());

-- Sub-agents with the explicit 'manage_offers' permission get insert /
-- update / delete too — separate narrow policies per command so a
-- sub-agent without the permission is rejected by the database itself,
-- not just by a hidden UI button.
drop policy if exists "offers_subagent_insert" on public.offers;
create policy "offers_subagent_insert" on public.offers
  for insert with check (public.has_sub_agent_permission('manage_offers'));

drop policy if exists "offers_subagent_update" on public.offers;
create policy "offers_subagent_update" on public.offers
  for update using (public.has_sub_agent_permission('manage_offers'))
  with check (public.has_sub_agent_permission('manage_offers'));

drop policy if exists "offers_subagent_delete" on public.offers;
create policy "offers_subagent_delete" on public.offers
  for delete using (public.has_sub_agent_permission('manage_offers'));


-- =========================================================
-- PART 3 — CUSTOMER ⇄ ADMIN MESSAGES
-- =========================================================

-- One row per message. `customer_id` identifies the conversation
-- thread (always the customer's auth user id, regardless of who sent
-- the message) so both sides can filter on it simply and RLS can
-- enforce ownership with a single predicate.
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer', 'admin')),
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_customer on public.messages (customer_id, created_at);

alter table public.messages enable row level security;

drop policy if exists "messages_select_own_thread_or_admin" on public.messages;
create policy "messages_select_own_thread_or_admin" on public.messages
  for select using (
    customer_id = auth.uid()
    or public.is_admin()
    or public.has_sub_agent_permission('manage_messages')
  );

-- A customer may only insert into their OWN thread, and only as
-- themselves (sender_id must equal their own auth id) — never on
-- behalf of another user, and never claiming to be 'admin'.
drop policy if exists "messages_customer_insert_own" on public.messages;
create policy "messages_customer_insert_own" on public.messages
  for insert with check (
    customer_id = auth.uid()
    and sender_id = auth.uid()
    and sender_role = 'customer'
  );

-- Admins (or an explicitly authorized sub-agent) may reply into ANY
-- thread, but only as themselves and only tagged 'admin'.
drop policy if exists "messages_admin_insert_any" on public.messages;
create policy "messages_admin_insert_any" on public.messages
  for insert with check (
    (public.is_admin() or public.has_sub_agent_permission('manage_messages'))
    and sender_id = auth.uid()
    and sender_role = 'admin'
  );

drop policy if exists "messages_mark_read" on public.messages;
create policy "messages_mark_read" on public.messages
  for update using (
    customer_id = auth.uid()
    or public.is_admin()
    or public.has_sub_agent_permission('manage_messages')
  )
  with check (
    customer_id = auth.uid()
    or public.is_admin()
    or public.has_sub_agent_permission('manage_messages')
  );

-- ---------------------------------------------------------
-- Auto-notify on new messages, using the existing notifications
-- table. Customer message -> notify every admin. Admin message ->
-- notify that customer. SECURITY DEFINER so it can write
-- notifications regardless of who sent the triggering message.
-- ---------------------------------------------------------
create or replace function public.notify_on_new_message()
returns trigger as $$
begin
  if new.sender_role = 'customer' then
    insert into public.notifications (user_id, title, message)
    select p.user_id, 'New message received', 'A customer sent a new message.'
    from public.profiles p
    where p.role = 'admin';
  else
    insert into public.notifications (user_id, title, message)
    values (new.customer_id, 'Admin replied', 'You have a new reply from support.');
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_notify_on_new_message on public.messages;
create trigger trg_notify_on_new_message
  after insert on public.messages
  for each row execute function public.notify_on_new_message();


-- =========================================================
-- PART 4 — ADMIN NOTIFICATION ON NEW REQUEST
-- (submission -> admin notification already exists since
-- 04_admin_notifications.sql; requests had no equivalent yet)
-- =========================================================

create or replace function public.notify_admins_new_request()
returns trigger as $$
begin
  insert into public.notifications (user_id, title, message)
  select
    p.user_id,
    'New request received',
    'New request received from ' || new.username || ' (Ref: ' || new.reference_number || ')'
  from public.profiles p
  where p.role = 'admin';

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_notify_admins_new_request on public.requests;
create trigger trg_notify_admins_new_request
  after insert on public.requests
  for each row execute function public.notify_admins_new_request();


-- =========================================================
-- PART 5 — AUDIT LOG FOUNDATION
-- =========================================================

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text,
  action text not null,
  entity text not null,
  entity_id uuid,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity, entity_id);

alter table public.audit_logs enable row level security;

-- Admin-only, read-only from the client. Rows are written exclusively
-- by the SECURITY DEFINER trigger function below, never by direct
-- client inserts (no insert policy is granted to anyone).
drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select" on public.audit_logs
  for select using (public.is_admin());

create or replace function public.write_audit_log()
returns trigger as $$
declare
  v_actor_role text;
  v_action text;
  v_entity_id uuid;
begin
  select role into v_actor_role from public.profiles where user_id = auth.uid();
  if v_actor_role is null then
    select 'sub_agent' into v_actor_role from public.sub_agents where auth_user_id = auth.uid();
  end if;

  if tg_op = 'INSERT' then
    v_action := 'created';
    v_entity_id := new.id;
  elsif tg_op = 'UPDATE' then
    v_action := 'updated';
    v_entity_id := new.id;
  else
    v_action := 'deleted';
    v_entity_id := old.id;
  end if;

  insert into public.audit_logs (actor_id, actor_role, action, entity, entity_id)
  values (auth.uid(), coalesce(v_actor_role, 'unknown'), v_action, tg_table_name, v_entity_id);

  return coalesce(new, old);
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_audit_products on public.products;
create trigger trg_audit_products
  after insert or update or delete on public.products
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_payment_methods on public.payment_methods;
create trigger trg_audit_payment_methods
  after insert or update or delete on public.payment_methods
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_offers on public.offers;
create trigger trg_audit_offers
  after insert or update or delete on public.offers
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_sub_agents on public.sub_agents;
create trigger trg_audit_sub_agents
  after insert or update or delete on public.sub_agents
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_submissions on public.submissions;
create trigger trg_audit_submissions
  after update on public.submissions
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_requests on public.requests;
create trigger trg_audit_requests
  after update on public.requests
  for each row execute function public.write_audit_log();


-- =========================================================
-- PART 6 — REALTIME
-- notifications was already added to supabase_realtime in
-- 04_admin_notifications.sql. Add the new tables that also need live
-- updates. Guarded with existence checks (see the comment in
-- 04_admin_notifications.sql) so a table already being a publication
-- member can never abort this whole script's transaction.
-- =========================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'offers'
  ) then
    alter publication supabase_realtime add table public.offers;
  end if;
end $$;
