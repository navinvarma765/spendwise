import { redirect } from "next/navigation";
import { CategoriesClient } from "@/components/categories/CategoriesClient";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

export default async function CategoriesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase.from("categories").select("id,name,type,color").order("name");
  if (error) {
    return (
      <div className="card p-8 text-center" role="alert">
        <h1 className="text-lg font-semibold">Could not load categories</h1>
        <p className="mt-2 text-sm text-gray-400">Refresh the page to try again.</p>
      </div>
    );
  }

  return <CategoriesClient userId={user.id} categories={(data ?? []) as Category[]} />;
}
