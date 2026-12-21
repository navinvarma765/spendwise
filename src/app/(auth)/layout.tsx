import { Wallet } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="fixed right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-500">
            <Wallet className="h-5 w-5 text-on-accent" aria-hidden />
          </span>
          <span className="text-xl font-semibold tracking-tight">SpendWise</span>
        </div>
        <div className="card p-6">{children}</div>
      </div>
    </main>
  );
}
