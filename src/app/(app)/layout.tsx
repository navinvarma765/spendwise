import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { getBudgetItems, toAlerts } from "@/lib/data";
import { getServerYearMonth } from "@/lib/now";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profileRes, budgetItems] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    getBudgetItems(supabase, getServerYearMonth()),
  ]);

  const email = user.email ?? "";
  const name = profileRes.data?.full_name || email.split("@")[0] || "there";
  // If the budget query fails the bell simply shows no alerts. Pages show their own errors.
  const alerts = budgetItems ? toAlerts(budgetItems) : [];

  return (
    <AppShell user={{ name, email }} alerts={alerts}>
      {children}
    </AppShell>
  );
}
