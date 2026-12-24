"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { firstErrors, resetPasswordSchema } from "@/lib/validation";
import { Field } from "@/components/ui/Field";
import { useToast } from "@/components/ui/ToastProvider";

export function ResetPasswordForm() {
  const router = useRouter();
  const { notify } = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setFormError(null);

    const parsed = resetPasswordSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) return setErrors(firstErrors(parsed.error));
    setErrors({});

    setLoading(true);
    try {
      const { error } = await createClient().auth.updateUser({ password: parsed.data.password });
      if (error) {
        setFormError(
          error.message.toLowerCase().includes("different")
            ? "Choose a password you have not used before."
            : "Could not change the password. Ask for a new reset link and try again."
        );
        return;
      }
      notify("Password changed. You are logged in.");
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setFormError("Something went wrong. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3.5">
      {formError && (
        <p role="alert" className="rounded-md border border-expense/40 bg-white/70 px-3 py-2 text-xs text-expense">
          {formError}
        </p>
      )}
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="New password"
        hint="At least 8 characters, with a letter and a number."
        error={errors.password}
        disabled={loading}
      />
      <Field
        label="Confirm new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder="Confirm new password"
        error={errors.confirmPassword}
        disabled={loading}
      />
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Change password
      </button>
    </form>
  );
}
