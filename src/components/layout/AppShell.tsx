"use client";

import { Suspense, useCallback, useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import type { BudgetAlert } from "@/lib/types";

export interface ShellUser {
  name: string;
  email: string;
}

export function AppShell({ user, alerts, children }: { user: ShellUser; alerts: BudgetAlert[]; children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-on-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>
      <Sidebar open={sidebarOpen} onClose={closeSidebar} user={user} />
      <div className="lg:pl-64">
        <Suspense fallback={<div className="h-[73px] border-b border-white/5" />}>
          <Header onMenuClick={() => setSidebarOpen(true)} userName={user.name} alerts={alerts} />
        </Suspense>
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6 outline-none sm:px-6">{children}</main>
      </div>
    </div>
  );
}
