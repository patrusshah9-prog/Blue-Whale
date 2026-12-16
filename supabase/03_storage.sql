-- =========================================================
-- BLUE WHALE CASINO — STORAGE BUCKETS + POLICIES
-- Run after 02_rls.sql
-- =========================================================

-- ---------------------------------------------------------
-- Buckets
-- product-images and payment-qr are public (product photos and QR
-- codes are meant to be visible on the public homepage/submit page).
-- submission-screenshots is PRIVATE — customer proof-of-payment images
-- must never be publicly accessible.
-- ---------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('payment-qr', 'payment-qr', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('submission-screenshots', 'submission-screenshots', false)
on conflict (id) do nothing;

-- ---------------------------------------------------------
-- product-images: public read, admin-only write
-- ---------------------------------------------------------
drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_write" on storage.objects;
create policy "product_images_admin_write" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update" on storage.objects
  for update using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects
  for delete using (bucket_id = 'product-images' and public.is_admin());

-- ---------------------------------------------------------
-- payment-qr: public read, admin-only write
-- ---------------------------------------------------------
drop policy if exists "payment_qr_public_read" on storage.objects;
create policy "payment_qr_public_read" on storage.objects
  for select using (bucket_id = 'payment-qr');

drop policy if exists "payment_qr_admin_write" on storage.objects;
create policy "payment_qr_admin_write" on storage.objects
  for insert with check (bucket_id = 'payment-qr' and public.is_admin());

drop policy if exists "payment_qr_admin_update" on storage.objects;
create policy "payment_qr_admin_update" on storage.objects
  for update using (bucket_id = 'payment-qr' and public.is_admin());

drop policy if exists "payment_qr_admin_delete" on storage.objects;
create policy "payment_qr_admin_delete" on storage.objects
  for delete using (bucket_id = 'payment-qr' and public.is_admin());

-- ---------------------------------------------------------
-- submission-screenshots: PRIVATE.
-- Convention: uploaded object path must be "<user_id>/<filename>" so
-- policies can check ownership from the path itself. The app's
-- ImageUpload component follows this convention.
-- ---------------------------------------------------------
drop policy if exists "screenshots_owner_read" on storage.objects;
create policy "screenshots_owner_read" on storage.objects
  for select using (
    bucket_id = 'submission-screenshots'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );

drop policy if exists "screenshots_owner_insert" on storage.objects;
create policy "screenshots_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'submission-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "screenshots_owner_delete" on storage.objects;
create policy "screenshots_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'submission-screenshots'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );
