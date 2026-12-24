import { AuthForm } from "@/components/auth/AuthForm";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { safeNextPath } from "@/lib/auth";

export default function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  return (
    <>
      <AuthHeader title="Login" />
      {searchParams.error && (
        <p role="alert" className="mb-4 rounded-md border border-expense/40 bg-white/70 px-3 py-2 text-xs text-expense">
          That link is invalid or has expired. Log in, or ask for a new link.
        </p>
      )}
      <AuthForm mode="login" next={safeNextPath(searchParams.next)} />
    </>
  );
}
