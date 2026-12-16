# Blue Whale Casino

A production-ready Next.js + Supabase application for product display and
manual payment submission review. Customers browse products (no prices),
click a product to jump straight into the submission flow, submit proof
of payment against admin-configured payment methods, and submit
withdrawal-style requests — all manually reviewed by an admin. No
payment gateway, no automatic verification, no cart.

## Tech stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS (dark premium "Blue Whale Casino" theme — deep ocean
  navy / aqua blue / casino gold)
- Supabase Auth, Postgres, Storage, Realtime
- `@supabase/ssr` for proper session handling in Server Components,
  Client Components, and Middleware

---

## 1. Create a Supabase project

Go to [supabase.com](https://supabase.com), create a new project, and
wait for provisioning to finish.

## 2. Find your Project URL and publishable (anon) key

In the Supabase dashboard: **Project Settings → API**.

- **Project URL** looks like `https://xxxxxxxxxxxx.supabase.co`.
- **anon / publishable key** — safe to expose to the browser.
- Do **not** copy the `service_role` key into this project. It is never
  used by this app and must never reach the browser.

## 3. Configure environment variables

Copy `.env.local.example` to `.env.local` and fill in your values (if
you're updating an existing local project, keep your existing
`.env.local` — it was not touched or regenerated):

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-anon-key-here
```

## 4. Run the database migrations, in order

Open **Supabase Dashboard → SQL Editor**, paste and run each file, in
this exact order:

1. `supabase/01_schema.sql` — core tables, triggers
2. `supabase/02_rls.sql` — row level security policies
3. `supabase/03_storage.sql` — storage buckets + policies
4. `supabase/04_admin_notifications.sql` — **new**: auto-notifies every
   admin when a customer creates a submission, and enables Realtime on
   `notifications`
5. `supabase/05_sub_agents.sql` — **new**: the `sub_agents` table +
   admin-only RLS

All files are idempotent (safe to re-run) except `04_admin_notifications.sql`'s
final `alter publication` line — if that specific line errors with
"relation is already member of publication", that just means Realtime
is already on for that table; no action needed.

If you already ran `01_schema.sql`–`03_storage.sql` on an earlier
version of this project, you only need to run the two new files
(`04_admin_notifications.sql` and `05_sub_agents.sql`). Nothing in the
existing schema, RLS, or storage policies was changed or removed.

## 5. Supabase setting you must enable: Realtime on `notifications`

`04_admin_notifications.sql` runs `alter publication supabase_realtime
add table public.notifications;` for you. If your project's Realtime
publication is managed differently (or that statement fails silently
in your project), enable it manually instead:

**Dashboard → Database → Replication → supabase_realtime → toggle on
`public.notifications`.**

Realtime still respects your existing RLS policies — a browser only
ever receives change events for rows it's already allowed to `select`.

## 6. Configure Supabase Auth

In **Authentication → Providers**, ensure **Email** is enabled.

## 7. Run the app locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

## 8. Create the first admin account (unchanged)

Sign up normally, then in the SQL Editor:

```sql
update public.profiles
set role = 'admin'
where username = 'the_username_you_signed_up_with';
```

---

## What changed in this update

### 1–3. Rebrand + visual identity

- Brand renamed from "CHUWSSA CHUSSA" to **Blue Whale Casino**
  everywhere it was visible: header/nav, homepage hero, page `<title>`,
  admin banner, and a new footer.
- Homepage CTA renamed from "Submit Now" to **"Play Now"** — same
  `/submit` link, no functional change.
- Dark ocean theme via `tailwind.config.ts`
  (`accent` = casino gold, `ocean` = aqua-blue accents) and
  `globals.css` (gold-gradient buttons, radial ocean glow, glowing
  card borders on hover). Because components use the existing
  `accent-*` / `btn-primary` / `card` utility classes, the whole app
  reskins consistently without touching most component files.

### 4–6. Clickable products → pre-filled Submit page

*(carried over from the previous update, unchanged this round)*
`ProductCard` is a `Link` to `/submit?product=<id>`; the Submit page
reads that query param with `useSearchParams()` (wrapped in
`<Suspense>`) and preselects the product if it's a real, enabled
product ID; the product-selection list on Submit shows name + offer
only, no images.

### 7, 10. Admin notifications on new submissions (database-level, realtime)

- **New migration** `04_admin_notifications.sql` adds a trigger,
  `notify_admins_new_submission()`, on `AFTER INSERT` on
  `public.submissions`. For every profile with `role = 'admin'`, it
  inserts one row into the **existing** `public.notifications` table:
  title `"New submission received"`, message including the customer's
  username and the submission's reference number.
- This is a `SECURITY DEFINER` trigger (same pattern as the existing
  `notify_submission_change()` function), so it can write admin
  notifications even though the customer who triggered it has no RLS
  permission to write notifications for anyone but themselves. A
  customer can never fake an admin notification — they can't call this
  function directly, only cause it to fire by legitimately creating
  their own submission.
- Because it's a single `AFTER INSERT` trigger tied 1:1 to a submission
  row, exactly one notification is created per admin per submission —
  never zero, never duplicated.
- `Header.tsx` now also subscribes to Supabase Realtime
  (`postgres_changes` on `notifications`, filtered to the signed-in
  user) so the unread badge updates live, without a page refresh, for
  any logged-in user — including an admin watching the dashboard.
  Realtime respects RLS, so this is a performance filter, not a
  security boundary.

### 8. Unread badge in admin nav

The existing badge logic in `Header.tsx` (`link.label === "Notifications"
&& unread > 0`) already applied generically to whichever link array was
active, so no new component was needed. What did need fixing: the
admin nav previously only had a single **"/admin/notifications"** entry,
which is actually the *compose/send* tool, not a personal inbox — so an
admin had no way to read their own "new submission" alerts from the
nav. I:

- Renamed that entry to **"Send Notifications"**.
- Added a new **"Notifications"** entry pointing at `/notifications`
  (the existing customer notification-inbox page, which already works
  for any logged-in user regardless of role) so admins can view and
  mark their own notifications as read. The unread badge now appears
  next to this entry.

### 9. Pending-submission attention indicator

The dashboard's existing "Pending submissions" stat is untouched. I
added one thing above the stats grid: if the signed-in admin has any
unread notifications, a small gold pill appears
("🔔 N new submissions need attention") linking to `/notifications`.

### 11–12. Sub Agents (admin-only, no AI wired up)

- **New migration** `05_sub_agents.sql` creates `public.sub_agents`
  (`id`, `name`, `description`, `instructions`, `enabled`,
  `created_at`, `updated_at`) with RLS restricted entirely to admins
  (`for all using (is_admin()) with check (is_admin())`) — customers
  get zero access, not even read.
- **New page** `/admin/sub-agents` (added to the admin nav) with full
  create/edit/delete/enable-disable CRUD, following the same pattern
  as the existing Request Methods admin page.
- **No AI provider is connected.** Sub-agent "instructions" are stored
  as plain text and never sent anywhere or executed. Nothing here
  fakes an AI response. To actually wire this up later:
  1. Add a **server-side-only** env var (e.g. `AI_PROVIDER_API_KEY` —
     never `NEXT_PUBLIC_*`) in your hosting provider's environment
     settings.
  2. Add a Next.js Route Handler (e.g.
     `src/app/api/sub-agents/[id]/run/route.ts`) that reads the
     sub-agent's `instructions` from Supabase server-side, calls your
     AI provider from that route handler (never from the browser), and
     returns the result.
  3. Call that route from the admin UI when you're ready to actually
     run a sub-agent.

---

## Project structure

```
chuwssa-chussa/
├── src/
│   ├── middleware.ts              # session refresh + route gating
│   ├── app/
│   │   ├── layout.tsx / page.tsx  # root layout + homepage
│   │   ├── login/ signup/
│   │   ├── submit/                # full one-page submission flow
│   │   ├── request/
│   │   ├── notifications/         # personal inbox — used by customers AND admins
│   │   ├── history/
│   │   ├── profile/
│   │   └── admin/
│   │       ├── layout.tsx         # server-side admin gate
│   │       ├── page.tsx           # dashboard
│   │       ├── products/
│   │       ├── payment-methods/
│   │       ├── submissions/
│   │       ├── requests/
│   │       ├── customers/
│   │       ├── notifications/     # compose/send tool
│   │       ├── request-methods/
│   │       ├── request-rules/
│   │       ├── sub-agents/        # NEW
│   │       └── settings/
│   ├── components/                # Header, Footer, ProductCard, ImageUpload, etc.
│   ├── lib/supabase/               # client.ts, server.ts, authz.ts, signedUrl.ts
│   └── types/database.ts
└── supabase/
    ├── 01_schema.sql
    ├── 02_rls.sql
    ├── 03_storage.sql
    ├── 04_admin_notifications.sql  # NEW
    └── 05_sub_agents.sql           # NEW
```

## Security notes

- The `service_role` key is never used anywhere in this codebase.
- Admin authorization is checked **server-side** in `admin/layout.tsx`
  by reading `role` from the database — never from a client-supplied
  value — and is enforced **again** at the database layer by RLS.
- The new admin-notification trigger and the `sub_agents` table follow
  the same RLS/security-definer patterns already used elsewhere in the
  schema; no existing policy was loosened.
- Customer screenshots remain private, served only via short-lived
  signed URLs.

## Commands to run

```bash
npm install
npm run build   # verify the production build/type-check passes
npm run dev     # local development
```

## Final testing checklist (additions for this update)

- [ ] Clicking a product card goes to `/submit?product=<id>` and that
      product shows pre-checked
- [ ] Submit page product list shows name + offer only, no images
- [ ] Submitting creates exactly one notification per admin (check the
      `notifications` table, not just the badge)
- [ ] Admin nav "Notifications" (inbox) badge count matches unread rows
      for that admin's `user_id`
- [ ] Opening a notification and it being marked read decrements the
      badge, and this is reflected in the database (`is_read = true`)
- [ ] With two browser tabs open as the same admin, submitting from a
      third (customer) session updates the badge in both admin tabs
      without a refresh (requires Realtime enabled — see step 5 above)
- [ ] `/admin/sub-agents` is reachable by an admin and returns
      "not found"/redirect for a customer who tries the URL directly
- [ ] Existing customer/admin flows (login, persistent session,
      payment methods, submissions, history, requests) all still work
