-- =========================================================
-- BLUE WHALE CASINO — ROW LEVEL SECURITY
-- Run after 01_schema.sql
-- =========================================================

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.payment_methods enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_items enable row level security;
alter table public.request_methods enable row level security;
alter table public.requests enable row level security;
alter table public.request_rules enable row level security;
alter table public.notifications enable row level security;

-- ---------------------------------------------------------
-- Helper: is the current user an admin?
-- SECURITY DEFINER so it can read profiles without recursing into RLS,
-- and STABLE so Postgres can use it efficiently in policies.
-- ---------------------------------------------------------
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where user_id = auth.uid() and role = 'admin'
  );
$$ language sql stable security definer set search_path = public;

-- ---------------------------------------------------------
-- profiles
-- ---------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "profiles_update_own_safe_fields" on public.profiles;
create policy "profiles_update_own_safe_fields" on public.profiles
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id and role = (select role from public.profiles p where p.user_id = auth.uid()));
-- Note: the with-check pins role to its existing value, so a customer
-- can never change their own role even via a crafted update request.

drop policy if exists "profiles_admin_manage" on public.profiles;
create policy "profiles_admin_manage" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------
-- products
-- ---------------------------------------------------------
drop policy if exists "products_select_enabled_or_admin" on public.products;
create policy "products_select_enabled_or_admin" on public.products
  for select using (enabled = true or public.is_admin());

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------
-- payment_methods
-- ---------------------------------------------------------
drop policy if exists "payment_methods_select_enabled_or_admin" on public.payment_methods;
create policy "payment_methods_select_enabled_or_admin" on public.payment_methods
  for select using (enabled = true or public.is_admin());

drop policy if exists "payment_methods_admin_write" on public.payment_methods;
create policy "payment_methods_admin_write" on public.payment_methods
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------
-- submissions
-- ---------------------------------------------------------
drop policy if exists "submissions_select_own_or_admin" on public.submissions;
create policy "submissions_select_own_or_admin" on public.submissions
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "submissions_insert_own" on public.submissions;
create policy "submissions_insert_own" on public.submissions
  for insert with check (auth.uid() = user_id);

drop policy if exists "submissions_admin_update" on public.submissions;
create policy "submissions_admin_update" on public.submissions
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "submissions_admin_delete" on public.submissions;
create policy "submissions_admin_delete" on public.submissions
  for delete using (public.is_admin());

-- ---------------------------------------------------------
-- submission_items
-- ---------------------------------------------------------
drop policy if exists "submission_items_select_own_or_admin" on public.submission_items;
create policy "submission_items_select_own_or_admin" on public.submission_items
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.submissions s
      where s.id = submission_items.submission_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "submission_items_insert_own" on public.submission_items;
create policy "submission_items_insert_own" on public.submission_items
  for insert with check (
    exists (
      select 1 from public.submissions s
      where s.id = submission_items.submission_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "submission_items_admin_write" on public.submission_items;
create policy "submission_items_admin_write" on public.submission_items
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------
-- request_methods
-- ---------------------------------------------------------
drop policy if exists "request_methods_select_enabled_or_admin" on public.request_methods;
create policy "request_methods_select_enabled_or_admin" on public.request_methods
  for select using (enabled = true or public.is_admin());

drop policy if exists "request_methods_admin_write" on public.request_methods;
create policy "request_methods_admin_write" on public.request_methods
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------
-- requests
-- ---------------------------------------------------------
drop policy if exists "requests_select_own_or_admin" on public.requests;
create policy "requests_select_own_or_admin" on public.requests
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "requests_insert_own" on public.requests;
create policy "requests_insert_own" on public.requests
  for insert with check (auth.uid() = user_id);

drop policy if exists "requests_admin_update" on public.requests;
create policy "requests_admin_update" on public.requests
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "requests_admin_delete" on public.requests;
create policy "requests_admin_delete" on public.requests
  for delete using (public.is_admin());

-- ---------------------------------------------------------
-- request_rules
-- ---------------------------------------------------------
drop policy if exists "request_rules_select_enabled_or_admin" on public.request_rules;
create policy "request_rules_select_enabled_or_admin" on public.request_rules
  for select using (enabled = true or public.is_admin());

drop policy if exists "request_rules_admin_write" on public.request_rules;
create policy "request_rules_admin_write" on public.request_rules
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------
-- notifications
-- ---------------------------------------------------------
drop policy if exists "notifications_select_own_or_admin" on public.notifications;
create policy "notifications_select_own_or_admin" on public.notifications
  for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "notifications_update_own_mark_read" on public.notifications;
create policy "notifications_update_own_mark_read" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "notifications_admin_write" on public.notifications;
create policy "notifications_admin_write" on public.notifications
  for all using (public.is_admin()) with check (public.is_admin());
