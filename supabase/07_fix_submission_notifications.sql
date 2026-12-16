-- =========================================================
-- BLUE WHALE CASINO — BUGFIX: ADMIN SUBMISSION NOTIFICATIONS
--
-- ROOT CAUSE: 04_admin_notifications.sql ended with a bare
-- `alter publication supabase_realtime add table public.notifications;`
-- If that table was already a publication member when the script ran
-- (e.g. Realtime had already been turned on for it), that statement
-- throws — and because the Supabase SQL Editor runs a pasted script as
-- one transaction, the error rolled back the trigger created earlier
-- in that same script. Net effect: the trigger silently never existed,
-- even though the script appeared to run.
--
-- This file only re-asserts that one trigger, with no risky trailing
-- statement, so it's safe to run on its own, any number of times.
-- =========================================================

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

-- Belt-and-suspenders: confirm notifications is actually in the
-- realtime publication (guarded, cannot error/rollback anything).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
