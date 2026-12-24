import { AuthForm } from "@/components/auth/AuthForm";
import { AuthHeader } from "@/components/auth/AuthHeader";

export default function RegisterPage() {
  return (
    <>
      <AuthHeader title="Register" subtitle="Track income, expenses and budgets in one place." />
      <AuthForm mode="register" next="/dashboard" />
    </>
  );
}
