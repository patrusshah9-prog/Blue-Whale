-- =========================================================
-- BLUE WHALE CASINO — CORE SCHEMA
-- Run this in the Supabase SQL editor (or via CLI migration).
-- =========================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------
-- profiles
-- ---------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- products  (NO price column, by design)
-- ---------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_url text,
  offer text,
  enabled boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- payment_methods
-- ---------------------------------------------------------
create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  account_reference text not null,
  qr_image_url text,
  instructions text,
  enabled boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- submissions
-- ---------------------------------------------------------
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  amount_paid numeric(12, 2) not null check (amount_paid > 0),
  payment_method_id uuid references public.payment_methods(id) on delete set null,
  transaction_reference text not null,
  screenshot_url text,
  note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- submission_items  (no quantity column, by design)
-- ---------------------------------------------------------
create table if not exists public.submission_items (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name_snapshot text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- request_methods
-- ---------------------------------------------------------
create table if not exists public.request_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  instructions text,
  enabled boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- requests
-- ---------------------------------------------------------
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  amount numeric(12, 2) not null check (amount > 0),
  request_method_id uuid references public.request_methods(id) on delete set null,
  account_details text not null,
  message text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'completed')),
  admin_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- request_rules
-- ---------------------------------------------------------
create table if not exists public.request_rules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text,
  minimum_amount numeric(12, 2),
  maximum_amount numeric(12, 2),
  instructions text,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- notifications
-- ---------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------
create index if not exists idx_products_enabled_order on public.products (enabled, display_order);
create index if not exists idx_payment_methods_enabled_order on public.payment_methods (enabled, display_order);
create index if not exists idx_submissions_user on public.submissions (user_id, created_at desc);
create index if not exists idx_submissions_status on public.submissions (status);
create index if not exists idx_submission_items_submission on public.submission_items (submission_id);
create index if not exists idx_requests_user on public.requests (user_id, created_at desc);
create index if not exists idx_requests_status on public.requests (status);
create index if not exists idx_request_methods_enabled_order on public.request_methods (enabled, display_order);
create index if not exists idx_notifications_user on public.notifications (user_id, created_at desc);
create index if not exists idx_notifications_unread on public.notifications (user_id, is_read);

-- ---------------------------------------------------------
-- updated_at trigger helper
-- ---------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_payment_methods_updated_at on public.payment_methods;
create trigger trg_payment_methods_updated_at before update on public.payment_methods
  for each row execute function public.set_updated_at();

drop trigger if exists trg_submissions_updated_at on public.submissions;
create trigger trg_submissions_updated_at before update on public.submissions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_request_methods_updated_at on public.request_methods;
create trigger trg_request_methods_updated_at before update on public.request_methods
  for each row execute function public.set_updated_at();

drop trigger if exists trg_requests_updated_at on public.requests;
create trigger trg_requests_updated_at before update on public.requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_request_rules_updated_at on public.request_rules;
create trigger trg_request_rules_updated_at before update on public.request_rules
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------
-- Auto-create a profile row whenever a new auth user signs up.
-- New users always get role = 'customer'. Admin role can only be
-- granted afterwards via the Supabase SQL editor (see README, "First
-- Admin Account") — it is never selectable during signup.
-- ---------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
declare
  base_username text;
  final_username text;
  suffix int := 0;
begin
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------
-- Notification helper triggers: notify customer automatically when a
-- submission or request status changes or gets an admin response.
-- ---------------------------------------------------------
create or replace function public.notify_submission_change()
returns trigger as $$
begin
  if (tg_op = 'UPDATE') and (
    new.status is distinct from old.status
    or new.admin_response is distinct from old.admin_response
  ) then
    insert into public.notifications (user_id, title, message)
    values (
      new.user_id,
      'Submission ' || new.reference_number || ' updated',
      case
        when new.status is distinct from old.status then
          'Your submission status is now: ' || new.status ||
          coalesce('. ' || new.admin_response, '')
        else
          'Admin response added: ' || coalesce(new.admin_response, '')
      end
    );
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_notify_submission_change on public.submissions;
create trigger trg_notify_submission_change after update on public.submissions
  for each row execute function public.notify_submission_change();

create or replace function public.notify_request_change()
returns trigger as $$
begin
  if (tg_op = 'UPDATE') and (
    new.status is distinct from old.status
    or new.admin_response is distinct from old.admin_response
  ) then
    insert into public.notifications (user_id, title, message)
    values (
      new.user_id,
      'Request ' || new.reference_number || ' updated',
      case
        when new.status is distinct from old.status then
          'Your request status is now: ' || new.status ||
          coalesce('. ' || new.admin_response, '')
        else
          'Admin response added: ' || coalesce(new.admin_response, '')
      end
    );
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_notify_request_change on public.requests;
create trigger trg_notify_request_change after update on public.requests
  for each row execute function public.notify_request_change();
