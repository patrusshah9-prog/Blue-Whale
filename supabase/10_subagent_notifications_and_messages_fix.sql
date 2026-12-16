-- =========================================================
-- BLUE WHALE CASINO — MIGRATION 10
-- Fixes: sub-agents never received system notifications (triggers only
-- ever queried public.profiles where role='admin', and sub-agents
-- deliberately have no profiles row); sub-agents with manage_messages
-- couldn't see customer names on the Messages page (profiles RLS only
-- allowed reading your own row or being an admin). Also grants
-- sub-agents with manage_notifications the ability to send
-- notifications, matching how manage_offers/manage_messages/etc.
-- already grant their respective write access.
--
-- Every change here is additive/CREATE-OR-REPLACE — no existing
-- trigger, policy, or table is dropped or renamed, and admin/customer
-- notification behavior is unchanged.
-- =========================================================


-- =========================================================
-- PART 1 — SYSTEM NOTIFICATIONS NOW ALSO REACH AUTHORIZED SUB-AGENTS
-- =========================================================

-- New submission: notify every admin (unchanged) AND every enabled
-- sub-agent with 'manage_submissions'.
create or replace function public.notify_admins_new_submission()
returns trigger as $$
begin
  insert into public.notifications (user_id, title, message)
  select p.user_id, 'New submission received',
         'New submission received from ' || new.username || ' (Ref: ' || new.reference_number || ')'
  from public.profiles p
  where p.role = 'admin';

  insert into public.notifications (user_id, title, message)
  select sa.auth_user_id, 'New submission received',
         'New submission received from ' || new.username || ' (Ref: ' || new.reference_number || ')'
  from public.sub_agents sa
  where sa.enabled = true
    and sa.auth_user_id is not null
    and 'manage_submissions' = any(sa.permissions);

  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- Trigger itself is unchanged (same name, same table, same timing) —
-- CREATE OR REPLACE FUNCTION above is enough, but re-asserting the
-- trigger costs nothing and guards against the 04/07 rollback issue
-- documented in 07_fix_submission_notifications.sql ever recurring.
drop trigger if exists trg_notify_admins_new_submission on public.submissions;
create trigger trg_notify_admins_new_submission
  after insert on public.submissions
  for each row execute function public.notify_admins_new_submission();


-- New request: same pattern, 'manage_requests'.
create or replace function public.notify_admins_new_request()
returns trigger as $$
begin
  insert into public.notifications (user_id, title, message)
  select p.user_id, 'New request received',
         'New request received from ' || new.username || ' (Ref: ' || new.reference_number || ')'
  from public.profiles p
  where p.role = 'admin';

  insert into public.notifications (user_id, title, message)
  select sa.auth_user_id, 'New request received',
         'New request received from ' || new.username || ' (Ref: ' || new.reference_number || ')'
  from public.sub_agents sa
  where sa.enabled = true
    and sa.auth_user_id is not null
    and 'manage_requests' = any(sa.permissions);

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists trg_notify_admins_new_request on public.requests;
create trigger trg_notify_admins_new_request
  after insert on public.requests
  for each row execute function public.notify_admins_new_request();


-- New customer message: same pattern, 'manage_messages'. The
-- customer-facing "Admin replied" branch is untouched.
create or replace function public.notify_on_new_message()
returns trigger as $$
begin
  if new.sender_role = 'customer' then
    insert into public.notifications (user_id, title, message)
    select p.user_id, 'New message received', 'A customer sent a new message.'
    from public.profiles p
    where p.role = 'admin';

    insert into public.notifications (user_id, title, message)
    select sa.auth_user_id, 'New message received', 'A customer sent a new message.'
    from public.sub_agents sa
    where sa.enabled = true
      and sa.auth_user_id is not null
      and 'manage_messages' = any(sa.permissions);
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
-- PART 2 — SUB-AGENTS WITH manage_notifications CAN SEND NOTIFICATIONS
-- The existing "notifications_admin_write" policy (for all, admin
-- only) is untouched. This is a narrow, additive INSERT-only grant —
-- a sub-agent still can never update/delete another user's
-- notifications (no matching policy exists for that).
-- =========================================================

drop policy if exists "notifications_subagent_send" on public.notifications;
create policy "notifications_subagent_send" on public.notifications
  for insert with check (public.has_sub_agent_permission('manage_notifications'));


-- =========================================================
-- PART 3 — FIX: SUB-AGENTS WITH manage_messages (OR manage_notifications)
-- COULD NOT SEE CUSTOMER NAMES (profiles RLS only allowed reading your
-- own row, or being an admin — a sub-agent querying
-- `profiles where role = 'customer'` got zero rows back, so the
-- Messages page fell back to a generic "Customer" label instead of the
-- real username, and the notification-sending tool's recipient list
-- would render empty).
--
-- This grants READ-ONLY visibility into customer profile rows
-- specifically — never admin profiles, never write access — and only
-- to a sub-agent who already holds 'manage_messages' or
-- 'manage_notifications' (both features need to display a customer
-- picker/list).
-- =========================================================

drop policy if exists "profiles_subagent_read_customers" on public.profiles;
create policy "profiles_subagent_read_customers" on public.profiles
  for select using (
    role = 'customer'
    and (
      public.has_sub_agent_permission('manage_messages')
      or public.has_sub_agent_permission('manage_notifications')
    )
  );
