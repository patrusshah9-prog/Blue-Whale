-- =========================================================
-- BLUE WHALE CASINO — ADMIN NOTIFICATIONS ON NEW SUBMISSION
-- Run after 03_storage.sql. Reuses the existing public.notifications
-- table — no new notifications table is created.
-- =========================================================

-- ---------------------------------------------------------
-- Trigger function: on every new submission row, insert exactly one
-- notification row per admin profile. Runs as SECURITY DEFINER (same
-- pattern as notify_submission_change() in 01_schema.sql) so it can
-- write to public.notifications even though the inserting user is a
-- customer, who has no RLS permission to write admin notifications
-- directly. Because this only runs from an AFTER INSERT trigger tied
-- 1:1 to a submission row, it can never produce duplicate
-- notifications for the same submission.
-- ---------------------------------------------------------
create or replace function public.notify_admins_new_submission()
returns trigger as $$
begin
  insert into public.notifications (user_id, title, message)
  select
    p.user_id,
    'New submission received',
    'New submission received from ' || new.username || ' (Ref: ' || new.reference_number || ')'
  from public.profiles p
  where p.role = 'admin';

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_notify_admins_new_submission on public.submissions;
create trigger trg_notify_admins_new_submission
  after insert on public.submissions
  for each row execute function public.notify_admins_new_submission();

-- ---------------------------------------------------------
-- Realtime: allow the notifications table to stream postgres_changes
-- events so the admin dashboard can update instantly without a page
-- refresh. This does NOT change any RLS policy — Realtime respects the
-- existing RLS policies on public.notifications, so a given browser
-- session only ever receives events for rows it's allowed to SELECT.
--
-- Wrapped in a guarded DO block (rather than a bare ALTER PUBLICATION)
-- because a bare statement throws an error if the table is already a
-- publication member — and since the Supabase SQL Editor runs a pasted
-- script as a single transaction, that error would silently roll back
-- the trigger created above it in this same script.
-- ---------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
