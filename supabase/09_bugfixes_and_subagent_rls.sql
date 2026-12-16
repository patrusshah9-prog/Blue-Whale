-- =========================================================
-- BLUE WHALE CASINO — MIGRATION 09
-- Fixes mobile screenshot upload security + adds sub-agent RLS for
-- products, requests, submissions (manage_products / manage_requests /
-- manage_submissions permissions). Safe to re-run.
-- =========================================================


-- =========================================================
-- PART 1 — STORAGE: submission-screenshots must be PRIVATE with real
-- ownership policies, matching the actual path the app writes to:
-- `<auth_user_id>/<uuid>.<ext>` (see src/components/ImageUpload.tsx,
-- called from src/app/submit/page.tsx with
-- pathPrefix={profile?.user_id}).
--
-- If this bucket was ever created or toggled directly in the Supabase
-- Dashboard (outside the original 03_storage.sql), it may currently be
-- public with no policies — this section forces it back to the
-- correct, secure state regardless of how it got there.
-- =========================================================

update storage.buckets
set public = false
where id = 'submission-screenshots';

-- Explicitly allow the image types iPhones actually produce (HEIC/HEIF
-- from the camera roll, in addition to standard formats) and cap size
-- at 10MB — generous enough for a full-resolution iPhone photo, still
-- bounded. A bucket-level `allowed_mime_types` restriction that didn't
-- include HEIC/HEIF would cause the Storage API itself to reject an
-- iPhone upload with a 400 error even after client-side validation
-- accepts the file — this removes that possibility.
update storage.buckets
set
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/heic', 'image/heif'],
  file_size_limit = 10485760
where id = 'submission-screenshots';

-- Drop any prior policies on this bucket unconditionally before
-- recreating them, in case the live project has policies that don't
-- match what's in 03_storage.sql (e.g. created ad hoc in the Dashboard).
drop policy if exists "screenshots_owner_read" on storage.objects;
drop policy if exists "screenshots_owner_insert" on storage.objects;
drop policy if exists "screenshots_owner_delete" on storage.objects;
drop policy if exists "screenshots_subagent_read" on storage.objects;

-- Customers (and admins) can read only their own folder, or admins
-- read everything. Sub-agents with 'manage_submissions' can read any
-- screenshot too (needed to review submissions), via a separate policy
-- below rather than folding it in here, so each grant is independently
-- auditable.
create policy "screenshots_owner_read" on storage.objects
  for select using (
    bucket_id = 'submission-screenshots'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

create policy "screenshots_subagent_read" on storage.objects
  for select using (
    bucket_id = 'submission-screenshots'
    and public.has_sub_agent_permission('manage_submissions')
  );

-- A customer may only ever upload into a folder named after their own
-- auth id — never into another customer's folder. This is the actual
-- ownership check; note it does NOT use `using (true)` or
-- `with check (true)`.
create policy "screenshots_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'submission-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Only the owning customer or an admin may delete a screenshot.
-- Sub-agents (even with manage_submissions) cannot delete — matching
-- the existing rule that sub-agents never get destructive permissions.
create policy "screenshots_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'submission-screenshots'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );


-- =========================================================
-- PART 2 — SUB-AGENT ACCESS: products (manage_products)
-- Existing admin-only policies (products_select_enabled_or_admin,
-- products_admin_write from 02_rls.sql) are untouched; these are
-- additive narrow grants, same pattern as offers_subagent_* in
-- 06_major_update.sql.
-- =========================================================

drop policy if exists "products_subagent_select" on public.products;
create policy "products_subagent_select" on public.products
  for select using (public.has_sub_agent_permission('manage_products'));

drop policy if exists "products_subagent_insert" on public.products;
create policy "products_subagent_insert" on public.products
  for insert with check (public.has_sub_agent_permission('manage_products'));

drop policy if exists "products_subagent_update" on public.products;
create policy "products_subagent_update" on public.products
  for update using (public.has_sub_agent_permission('manage_products'))
  with check (public.has_sub_agent_permission('manage_products'));

-- Deliberately NO delete policy for sub-agents on products — deleting
-- products stays admin-only, consistent with sub-agents never getting
-- destructive permissions.


-- =========================================================
-- PART 3 — SUB-AGENT ACCESS: requests (manage_requests)
-- =========================================================

drop policy if exists "requests_subagent_select" on public.requests;
create policy "requests_subagent_select" on public.requests
  for select using (public.has_sub_agent_permission('manage_requests'));

drop policy if exists "requests_subagent_update" on public.requests;
create policy "requests_subagent_update" on public.requests
  for update using (public.has_sub_agent_permission('manage_requests'))
  with check (public.has_sub_agent_permission('manage_requests'));

-- No insert/delete for sub-agents — requests are customer-created and
-- only status/admin_response should ever be touched by staff.


-- =========================================================
-- PART 4 — SUB-AGENT ACCESS: submissions + submission_items
-- (manage_submissions)
-- =========================================================

drop policy if exists "submissions_subagent_select" on public.submissions;
create policy "submissions_subagent_select" on public.submissions
  for select using (public.has_sub_agent_permission('manage_submissions'));

drop policy if exists "submissions_subagent_update" on public.submissions;
create policy "submissions_subagent_update" on public.submissions
  for update using (public.has_sub_agent_permission('manage_submissions'))
  with check (public.has_sub_agent_permission('manage_submissions'));

drop policy if exists "submission_items_subagent_select" on public.submission_items;
create policy "submission_items_subagent_select" on public.submission_items
  for select using (public.has_sub_agent_permission('manage_submissions'));

-- No insert/delete for sub-agents on submissions or submission_items —
-- those are customer-created and admin-deletable only.
