import { AuthForm } from "@/components/auth/AuthForm";

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-lg font-semibold">Create your account</h1>
      <p className="mb-5 mt-1 text-sm text-gray-400">Track income, expenses and budgets in one place.</p>
      <AuthForm mode="register" next="/dashboard" />
    </>
  );
}
