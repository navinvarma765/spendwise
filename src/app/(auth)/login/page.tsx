import { AuthForm } from "@/components/auth/AuthForm";
import { safeNextPath } from "@/lib/auth";

export default function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  return (
    <>
      <h1 className="text-lg font-semibold">Log in</h1>
      <p className="mb-5 mt-1 text-sm text-gray-400">Pick up where you left off.</p>
      {searchParams.error && (
        <p role="alert" className="mb-4 rounded-xl border border-expense/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-expense">
          That confirmation link is invalid or has expired. Log in, or register again to get a new one.
        </p>
      )}
      <AuthForm mode="login" next={safeNextPath(searchParams.next)} />
    </>
  );
}
