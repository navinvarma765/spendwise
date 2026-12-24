import { AuthHeader } from "@/components/auth/AuthHeader";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeader title="New Password" subtitle="Choose a new password for your account." />
      <ResetPasswordForm />
    </>
  );
}
