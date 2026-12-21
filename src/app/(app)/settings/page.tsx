import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/settings/ProfileForm";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();

  return (
    <div className="max-w-xl">
      <h1 className="text-xl font-semibold">Settings</h1>
      <p className="mb-5 mt-1 text-sm text-gray-400">Manage your profile details.</p>
      <section className="card p-6" aria-label="Profile">
        {error ? (
          <p role="alert" className="text-sm text-expense">
            Could not load your profile. Refresh the page to try again.
          </p>
        ) : (
          <ProfileForm userId={user.id} email={user.email ?? ""} initialName={profile?.full_name ?? ""} />
        )}
      </section>
    </div>
  );
}
