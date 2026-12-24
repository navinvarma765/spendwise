"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { firstErrors, forgotPasswordSchema } from "@/lib/validation";
import { Field } from "@/components/ui/Field";

export function ForgotPasswordForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setFormError(null);

    const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) return setErrors(firstErrors(parsed.error));
    setErrors({});

    setLoading(true);
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${window.location.origin}/auth/reset`,
      });
      if (error) {
        setFormError(
          error.status === 429
            ? "Too many requests. Please wait a few minutes and try again."
            : "Could not send the email. Try again in a moment."
        );
        return;
      }
      // Same message whether or not the address has an account, so nobody can probe for accounts.
      setSentTo(parsed.data.email);
    } catch {
      setFormError("Something went wrong. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sentTo) {
    return (
      <div className="text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white/60 text-accent-text">
          <MailCheck className="h-6 w-6" aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-semibold">Check your email</h2>
        <p className="mt-2 text-sm text-[#2a2a2a]">
          If an account exists for <span className="font-semibold">{sentTo}</span>, we sent a link to choose a new password. It can take a minute to arrive.
        </p>
        <Link href="/login" className="mt-6 inline-block text-sm font-medium text-accent-text hover:underline">
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3.5">
      {formError && (
        <p role="alert" className="rounded-md border border-expense/40 bg-white/70 px-3 py-2 text-xs text-expense">
          {formError}
        </p>
      )}
      <Field label="Email" name="email" type="email" autoComplete="email" placeholder="username@gmail.com" error={errors.email} disabled={loading} />
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Send reset link
      </button>
      <p className="pt-2 text-center text-xs text-[#2a2a2a]">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-accent-text hover:underline">
          Back to login
        </Link>
      </p>
    </form>
  );
}
