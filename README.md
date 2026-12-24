# SpendWise

Personal finance tracker. Built in phases.

**Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Recharts, Lucide. Supabase and Vercel come in later phases.

## Status

- Phase 1: project setup and dashboard UI (done)
- Phase 2: Supabase auth, database, RLS, settings (done)
- Phase 3: transactions, categories, real dashboard data, Night/Morning mode (done)
- Phase 4: budgets, month-wise limits, bell alerts (done)
- Phase 5: analytics, monthly and yearly reports (done)
- Phase 6: responsive polish, accessibility, automated tests (done)
- Phase 7: deployment guide, security headers, CI (this version, see [DEPLOYMENT.md](DEPLOYMENT.md))

## Supabase setup

1. Create a project at https://supabase.com (free plan is fine).
2. Open the **SQL Editor** and run these six files from `supabase/migrations/`, one at a time, in this order:
   1. `0001_schema.sql` (tables, indexes, timestamps)
   2. `0002_rls.sql` (Row Level Security policies)
   3. `0003_new_user_trigger.sql` (creates a profile and default categories on signup)
   4. `0004_reporting_functions.sql` (totals used by the dashboard)
   5. `0005_analytics_functions.sql` (daily and category-by-month totals for Analytics)
   6. `0006_oauth_profile_names.sql` (saves the name of people who sign in with Google, GitHub or Facebook)

   If you use the Supabase CLI instead: `supabase link --project-ref <ref>` then `supabase db push`.
3. Go to **Project Settings > API** and copy the project URL and the anon (public) key.
4. Go to **Authentication > URL Configuration**. Set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the redirect URLs.
5. Optional for local testing: in **Authentication > Providers > Email**, turn off "Confirm email" so new accounts log in immediately. Leave it on if you want to test the confirmation email flow.

Never put the `service_role` key in this app or in any `NEXT_PUBLIC_` variable.

## Run locally

Needs Node.js 18.18 or newer.

```bash
cp .env.example .env.local   # then fill in the two Supabase values
npm install
npm run dev
```

Open http://localhost:3000. You will be sent to the login page.

## Login page

Email login, Forgot Password and the Google, GitHub and Facebook buttons are set up in [LOGIN_SETUP.md](LOGIN_SETUP.md).

## Deploy

Full steps for GitHub, Vercel and a production Supabase project, with a verification checklist, are in [DEPLOYMENT.md](DEPLOYMENT.md).

## Tests

```bash
npm test
```

Runs the code tests. The database self-test (`supabase/tests/database_selftest.sql`) and the browser checklist are described in [TESTING.md](TESTING.md).

## Project layout

```
supabase/migrations/  SQL files (run in order)
.github/workflows/    CI: tests, type check, build on every push
supabase/tests/       database self-test (run in the SQL Editor)
tests/                code tests (npm test)
src/
  middleware.ts       refreshes the session, protects private routes
  app/
    (app)/            private pages (sidebar + header shell)
    (auth)/           login and register
    auth/callback/    email confirmation link handler
    layout.tsx        root layout
    globals.css       Tailwind + card style
  components/
    layout/           AppShell, Sidebar, Header
    dashboard/        summary cards, charts, transactions, budgets
  lib/
    supabase/         browser client, server client, env check
    validation.ts     zod schemas for every form
    types.ts          shared data shapes
    format.ts         INR and date formatting
    sample-data.ts    Phase 1 sample data (replaced in Phase 2/3)
```
