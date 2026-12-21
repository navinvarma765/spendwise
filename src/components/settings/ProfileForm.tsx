"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { firstErrors, profileSchema } from "@/lib/validation";
import { Field } from "@/components/ui/Field";
import { useToast } from "@/components/ui/ToastProvider";

interface ProfileFormProps {
  userId: string;
  email: string;
  initialName: string;
}

export function ProfileForm({ userId, email, initialName }: ProfileFormProps) {
  const router = useRouter();
  const { notify } = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const parsed = profileSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) return setErrors(firstErrors(parsed.error));
    setErrors({});

    setSaving(true);
    try {
      const { error } = await createClient()
        .from("profiles")
        .update({ full_name: parsed.data.fullName })
        .eq("id", userId);
      if (error) {
        notify("Could not save your profile. Try again.", "error");
        return;
      }
      notify("Profile saved.");
      router.refresh();
    } catch {
      notify("Something went wrong. Check your connection and try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label="Full name" name="fullName" defaultValue={initialName} autoComplete="name" error={errors.fullName} disabled={saving} />
      <Field label="Email" name="email" type="email" value={email} readOnly hint="Your login email can not be changed here." />
      <Field label="Currency" name="currency" value="Indian rupee (₹)" readOnly hint="Amounts are shown in INR." />
      <button
        type="submit"
        disabled={saving}
        className="btn-primary"
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Save changes
      </button>
    </form>
  );
}
