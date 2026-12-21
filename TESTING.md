# Testing SpendWise

Three layers. The first two are automatic, the third is a checklist you run in the browser.

## 1. Code tests (no Supabase needed)

```bash
npm install
npm test
```

Covers month and timezone logic, URL filter parsing (including bad input), every form's validation rules, rupee formatting, and the Analytics calculations (totals, month-over-month change, trends, error handling). All 19 should pass.

## 2. Database self-test (needs your Supabase project)

1. Run the five migrations in `supabase/migrations/` in order.
2. Open the SQL Editor, paste the whole of `supabase/tests/database_selftest.sql` and run it.
3. The result must show **ALL TESTS PASSED**. A failure stops with a message starting `FAIL:`.

It creates two throwaway users and checks that: signup creates a profile and 9 categories, user B cannot read, change or delete user A's data, B cannot create rows for A or attach A's categories, bad data is rejected (zero amounts, duplicate budgets, bad colors), deleting a category keeps its transactions, logged-out visitors get nothing, and every dashboard/analytics function returns the right numbers. Everything is rolled back, so no test data stays.

## 3. Browser checklist

Use two accounts (A and B) so you can check data isolation. Tick each line.

**Accounts**
- [ ] Register A with a weak password (`abc`): form shows an error and does not submit.
- [ ] Register A properly. Confirm the email if your project requires it. You land on the dashboard.
- [ ] Log out from the profile menu, then open `/dashboard` directly: you are sent to the login page.
- [ ] Log in as A with a wrong password: generic error. Correct password: dashboard.
- [ ] Settings: change the name, save. The welcome text and sidebar update.

**Transactions**
- [ ] Add an income of 85000 (Salary) and three expenses in different categories.
- [ ] Submit the form empty, with amount 0 and with 3 decimals: each shows a clear error.
- [ ] Dashboard cards, donut and recent list now match what you entered. Refresh: nothing changes.
- [ ] Edit an expense (amount and category). Delete one: a confirmation appears first. Dashboard updates.
- [ ] Search by part of a title, filter by type, category and dates, use "Clear filters".
- [ ] Add 16+ transactions: pagination appears. Delete the last item on page 2: you land on page 1.

**Categories and budgets**
- [ ] Add, rename and recolor a category. Creating the same name twice shows an error.
- [ ] Delete a category that has transactions: they stay and show as Uncategorised.
- [ ] Create a budget for an expense category, then spend 85%: orange bar, bell shows a red dot. Spend past 100%: red bar, "over budget".
- [ ] Go back a month with the arrows: that month has its own budgets. Use "Copy from last month".

**Analytics**
- [ ] Monthly: cards, daily chart, comparison with last month, category list, biggest expenses.
- [ ] Yearly: month chart, category trends, highlights, month-by-month table. Totals match the dashboard.
- [ ] A month with no transactions shows a friendly empty message.

**Data isolation**
- [ ] Log in as B in a private window. B sees no transactions, budgets or custom categories from A.
- [ ] While logged in as B, paste an A-only URL such as `/transactions?category=<A's category id>`: empty list, no error leak.

**Responsive (resize the browser or use device mode)**
- [ ] 360 px wide (phone): menu button opens the sidebar, Escape or tapping outside closes it, nothing scrolls sideways, tables scroll inside their box, buttons are easy to tap.
- [ ] 768 px (tablet) and 1280 px (laptop): layout rearranges without overlaps.
- [ ] Night and Morning modes: charts, tooltips, forms and the budget bars are readable in both. Reload keeps your choice with no flash.

**Keyboard and screen reader basics**
- [ ] Press Tab once on any page: a "Skip to main content" link appears.
- [ ] Open a form dialog: focus moves into it, Tab stays inside, Escape closes it and focus returns to the button.
- [ ] Every icon-only button has a tooltip or spoken label (edit, delete, notifications, menu).

**Timezone**
- [ ] After the first page load, the current month on the dashboard matches your local calendar, including just after midnight on the 1st.
