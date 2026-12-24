# Deploying SpendWise

Goal: code on GitHub, app on Vercel, data in a production Supabase project.
Allow about 30 to 45 minutes the first time. Everything here uses free plans.

You will need accounts on **GitHub**, **Vercel** and **Supabase**, plus Node.js 18.18+ and Git on your computer.

> Nothing below has been run against your accounts by the person who wrote this guide. Treat the app as **not deployed** until every box in section 8 is ticked.

---

## 1. Check the project locally first

```bash
npm install
npm test            # 19 code tests must pass
npm run typecheck   # no errors
npm run build       # needs the two Supabase variables, see section 2
```

If you have not run the app against a Supabase project yet, do that first (README.md, "Supabase setup") and go through TESTING.md. It is much easier to fix problems locally than on a live site.

## 2. Create the production Supabase project

Use a **separate project for production** so your test data never mixes with real data.

1. In Supabase click **New project**. Pick a name, a strong database password (save it in a password manager) and a region close to your users.
2. Open **SQL Editor** and run the six files in `supabase/migrations/` one at a time, in this order. Each should end with "Success":
   1. `0001_schema.sql`
   2. `0002_rls.sql`
   3. `0003_new_user_trigger.sql`
   4. `0004_reporting_functions.sql`
   5. `0005_analytics_functions.sql`
   6. `0006_oauth_profile_names.sql`

   Never edit a migration that has already run. For later changes, add a new file such as `0006_...sql`.
3. Run `supabase/tests/database_selftest.sql` in the SQL Editor. You must see **ALL TESTS PASSED**. It rolls back, so it leaves no data behind.
4. Go to **Table Editor** and confirm `profiles`, `categories`, `transactions` and `budgets` exist and show **RLS enabled**.
5. Open **Project Settings > API** and copy two values:
   - the **Project URL**
   - the **anon / public** key (newer dashboards may call it the publishable key)

   Do **not** copy or use the `service_role` / secret key anywhere in this app.

## 3. Push the code to GitHub

1. On GitHub create a **new private repository** (for example `spendwise`). Leave it empty: no README, no .gitignore.
2. In the project folder run:

```bash
git init
git add .
git status          # check: no .env.local and no node_modules in the list
git commit -m "SpendWise first version"
git branch -M main
git remote add origin https://github.com/<your-username>/spendwise.git
git push -u origin main
```

`.gitignore` already excludes `.env.local`, `node_modules` and `.next`. If `git status` ever shows a `.env` file, stop and fix that before committing.

The included workflow `.github/workflows/ci.yml` runs the tests, type check and build on every push. Open the repository's **Actions** tab to see it. It should turn green.

## 4. Deploy on Vercel

1. On vercel.com choose **Add New > Project** and import your GitHub repository.
2. Framework preset should say **Next.js**. Leave build and output settings as they are.
3. Open **Environment Variables** and add these two, for the **Production** and **Preview** environments:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | the Project URL from step 2.5 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon / public key from step 2.5 |

4. Click **Deploy**. When it finishes you get an address like `https://spendwise-xxxx.vercel.app`.

Notes on environment variables:
- Values starting with `NEXT_PUBLIC_` are **built into the site**. After changing one you must **redeploy** (Deployments > the latest one > Redeploy).
- The anon key is meant to be public. Your data is protected by the row level security policies, not by hiding this key.
- If you forget them, the site shows "Missing Supabase settings" instead of the app. Add them and redeploy.

## 5. Tell Supabase your live address

Without this, confirmation emails send people to the wrong place and logins can fail.

1. In Supabase open **Authentication > URL Configuration**.
2. Set **Site URL** to your live address, for example `https://spendwise-xxxx.vercel.app` (or your own domain).
3. Under **Redirect URLs** add both `https://spendwise-xxxx.vercel.app/auth/callback` and `https://spendwise-xxxx.vercel.app/auth/reset` (the second one makes "Forgot Password?" emails work). Social login buttons are covered in LOGIN_SETUP.md.
   For preview deployments you can also add `https://*-<your-vercel-team>.vercel.app/auth/callback`.
4. Keep `http://localhost:3000/auth/callback` in the list only on your development project, not on production.

## 6. Production settings worth doing

- **Email confirmation:** in **Authentication > Providers > Email** keep "Confirm email" turned **on** for production.
- **Email sending:** Supabase's built-in sender allows only a handful of emails per hour. Before sharing the app with real users, set up your own SMTP provider under **Authentication > SMTP Settings**.
- **Passwords:** in **Authentication** you can raise the minimum password length and turn on leaked-password protection if your plan offers it.
- **Backups:** check the Backups page of your plan and know how to restore.
- **Custom domain (optional):** Vercel project > Settings > Domains. After adding it, update the Site URL and Redirect URLs in section 5.

## 7. Updating the app later

- Code change: commit and `git push`. Vercel deploys automatically. Pull requests get a preview address.
- Database change: add a new numbered file in `supabase/migrations/`, run it in the production SQL Editor **before** pushing code that depends on it.
- Something broke after a deploy: Vercel > Deployments > pick the last good one > **Promote to Production** (instant rollback).

## 8. Final deployment verification checklist

Open the live address in a normal window and tick every line. Only then call it deployed.

**Build and config**
- [ ] GitHub Actions run is green.
- [ ] Vercel deployment shows **Ready**, no errors in the build log.
- [ ] `https://<your-address>/` sends you to the login page (not an error).
- [ ] No page shows "Missing Supabase settings".

**Accounts and email**
- [ ] Register a new account with a real email address.
- [ ] The confirmation email arrives and its link opens your **live** address (not localhost) and logs you in.
- [ ] Log out. Visiting `/dashboard` sends you to the login page. Log in again.

**Real use**
- [ ] Add an income and two expenses. Dashboard cards, donut and recent list update.
- [ ] Refresh the browser: the data is still there.
- [ ] Open the site on another device (for example your phone) and log in: the same data appears.
- [ ] Create a budget, go past 80% of it: the bar turns orange and the bell shows an alert.
- [ ] Analytics monthly and yearly pages load and match the dashboard totals.
- [ ] Edit a transaction, then delete one (a confirmation appears first).

**Security**
- [ ] Register a second account in a private window: it sees none of the first account's data.
- [ ] In Supabase **Table Editor** every table shows RLS enabled.
- [ ] On the live site, open View Source and search for `service_role`: it must not appear.
- [ ] Run `curl -I https://<your-address>/login` and confirm you see `x-frame-options: DENY`, `x-content-type-options: nosniff` and `strict-transport-security`.
- [ ] GitHub repository is private (or contains no `.env` files if public).

**Look and feel**
- [ ] Night and Morning modes both look right, and the choice survives a reload.
- [ ] On a phone: menu opens, nothing scrolls sideways, forms are easy to use.
- [ ] The dashboard shows the correct current month for your timezone.

## Troubleshooting

| What you see | Likely cause and fix |
|---|---|
| "Missing Supabase settings" | The two environment variables are missing or misspelled on Vercel. Add them, then **redeploy**. |
| Dashboard says "Could not load your dashboard" | Migration 0004 or 0005 was not run in this Supabase project. Run them. |
| Confirmation link opens localhost or a "link invalid" page | Site URL and Redirect URLs in Supabase (section 5) still point to localhost. |
| Can register but never gets an email | Built-in email limit reached. Set up custom SMTP (section 6). |
| Logged in but bounced back to login | Cookies blocked in the browser, or the Supabase URL variable has a typo. |
| Build fails on Vercel with a type error | Run `npm run typecheck` and `npm run build` locally and fix the same error. |
| Changed an env variable but nothing changed | `NEXT_PUBLIC_` values are fixed at build time. Redeploy. |
