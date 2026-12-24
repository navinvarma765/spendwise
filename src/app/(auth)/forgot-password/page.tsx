import { AuthHeader } from "@/components/auth/AuthHeader";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeader title="Forgot Password?" subtitle="Enter your email and we will send you a link to reset it." />
      <ForgotPasswordForm />
    </>
  );
}
