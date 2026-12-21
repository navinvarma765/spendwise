"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { firstErrors, loginSchema, registerSchema } from "@/lib/validation";
import { Field } from "@/components/ui/Field";
import { useToast } from "@/components/ui/ToastProvider";

type Mode = "login" | "register";
const NETWORK_ERROR = "Something went wrong. Check your connection and try again.";

export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);

  async function handleLogin(raw: Record<string, unknown>) {
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) return setErrors(firstErrors(parsed.error));
    setErrors({});

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
      setFormError(
        error.message.toLowerCase().includes("email not confirmed")
          ? "Confirm your email first. Check your inbox for the link."
          : "Email or password is incorrect."
      );
      return;
    }
    notify("Welcome back!");
    router.replace(next);
    router.refresh();
  }

  async function handleRegister(raw: Record<string, unknown>) {
    const parsed = registerSchema.safeParse(raw);
    if (!parsed.success) return setErrors(firstErrors(parsed.error));
    setErrors({});

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.fullName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setFormError(error.message);
      return;
    }
    // With email confirmation on, an existing email comes back with no identities.
    if (data.user && data.user.identities?.length === 0) {
      setFormError("An account with this email already exists. Try logging in.");
      return;
    }
    if (data.session) {
      notify("Account created. Welcome to SpendWise!");
      router.replace("/dashboard");
      router.refresh();
      return;
    }
    setConfirmEmail(parsed.data.email);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setFormError(null);
    const raw = Object.fromEntries(new FormData(event.currentTarget));

    setLoading(true);
    try {
      if (mode === "login") await handleLogin(raw);
      else await handleRegister(raw);
    } catch {
      setFormError(NETWORK_ERROR);
    } finally {
      setLoading(false);
    }
  }

  if (confirmEmail) {
    return (
      <div className="text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent-text">
          <MailCheck className="h-6 w-6" aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-semibold">Check your email</h2>
        <p className="mt-2 text-sm text-gray-400">
          We sent a confirmation link to <span className="text-white">{confirmEmail}</span>. Open it to finish
          creating your account, then log in.
        </p>
        <Link href="/login" className="mt-6 inline-block text-sm text-accent-text hover:underline">
          Go to login
        </Link>
      </div>
    );
  }

  const isLogin = mode === "login";
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {formError && (
        <p role="alert" className="rounded-xl border border-expense/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-expense">
          {formError}
        </p>
      )}

      {!isLogin && (
        <Field label="Full name" name="fullName" autoComplete="name" error={errors.fullName} disabled={loading} />
      )}
      <Field label="Email" name="email" type="email" autoComplete="email" error={errors.email} disabled={loading} />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={isLogin ? "current-password" : "new-password"}
        error={errors.password}
        hint={isLogin ? undefined : "At least 8 characters, with a letter and a number."}
        disabled={loading}
      />
      {!isLogin && (
        <Field
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          disabled={loading}
        />
      )}

      <button
        type="submit"
        disabled={loading}
        className="btn-primary w-full"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {isLogin ? "Log in" : "Create account"}
      </button>

      <p className="text-center text-sm text-gray-400">
        {isLogin ? (
          <>
            New to SpendWise?{" "}
            <Link href="/register" className="text-accent-text hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-accent-text hover:underline">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
