"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Bell, ChevronLeft, ChevronRight, LogOut, Menu, Search, Settings, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { currentYearMonth, monthKey, monthLabel, parseMonth, shiftMonth } from "@/lib/months";
import { useToast } from "@/components/ui/ToastProvider";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { formatINR } from "@/lib/format";
import type { BudgetAlert } from "@/lib/types";

type MenuName = "bell" | "profile" | null;

export function Header({ onMenuClick, userName, alerts }: { onMenuClick: () => void; userName: string; alerts: BudgetAlert[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { notify } = useToast();
  const [query, setQuery] = useState("");
  const [openMenu, setOpenMenu] = useState<MenuName>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const current = currentYearMonth();
  const selected = parseMonth(searchParams.get("month"), current);
  const isCurrentMonth = monthKey(selected) >= monthKey(current);
  const showMonth = pathname === "/dashboard" || pathname === "/budgets";

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpenMenu(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenu(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function goToMonth(delta: number) {
    router.push(`${pathname}?month=${monthKey(shiftMonth(selected, delta))}`);
  }

  async function logout() {
    const { error } = await createClient().auth.signOut();
    if (error) {
      notify("Could not log out. Try again.", "error");
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/transactions?q=${encodeURIComponent(trimmed)}` : "/transactions");
  }

  return (
    <header className="sticky top-0 z-20 border-b border-white/5 bg-surface-bg/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-300 hover:bg-white/5 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="mr-auto min-w-0">
          <h1 className="truncate text-lg font-semibold">Welcome back, {userName}</h1>
          <p className="hidden text-sm text-gray-400 sm:block">Here is how your money looks.</p>
        </div>

        {showMonth && (
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-surface-card px-1 py-1">
            <button
              type="button"
              onClick={() => goToMonth(-1)}
              className="rounded-lg p-1.5 text-gray-300 hover:bg-white/5"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[8.5rem] text-center text-sm font-medium">{monthLabel(selected)}</span>
            <button
              type="button"
              onClick={() => goToMonth(1)}
              disabled={isCurrentMonth}
              className="rounded-lg p-1.5 text-gray-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={submitSearch} role="search" className="order-last w-full md:order-none md:w-64">
          <label htmlFor="global-search" className="sr-only">
            Search transactions
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden />
            <input
              id="global-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search transactions"
              maxLength={100}
              className="input !rounded-xl !bg-surface-card !py-2 pl-9"
            />
          </div>
        </form>

        <ThemeToggle />

        <div ref={menuRef} className="flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "bell" ? null : "bell")}
              className="relative rounded-xl border border-white/10 bg-surface-card p-2.5 text-gray-300 hover:text-white"
              aria-label={alerts.length > 0 ? `Notifications, ${alerts.length} budget alerts` : "Notifications"}
              aria-expanded={openMenu === "bell"}
            >
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-expense" aria-hidden />}
            </button>
            {openMenu === "bell" && (
              <div className="card absolute right-0 z-10 mt-2 w-72 p-4 text-sm">
                {alerts.length === 0 ? (
                  <>
                    <p className="font-medium">All clear</p>
                    <p className="mt-1 text-gray-400">You are within your budgets this month.</p>
                  </>
                ) : (
                  <>
                    <p className="font-medium">Budget alerts this month</p>
                    <ul className="mt-3 space-y-2.5">
                      {alerts.map((alert) => {
                        const over = alert.spent > alert.budget;
                        return (
                          <li key={alert.name} className="flex items-start gap-2">
                            <AlertTriangle className={`mt-0.5 h-4 w-4 shrink-0 ${over ? "text-expense" : "text-orange-400"}`} aria-hidden />
                            <span className="text-gray-300">
                              <span className="font-medium text-white">{alert.name}</span>{" "}
                              {over
                                ? `is ${formatINR(alert.spent - alert.budget)} over budget`
                                : `has used ${Math.round((alert.spent / alert.budget) * 100)}% of its budget`}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <Link href="/budgets" onClick={() => setOpenMenu(null)} className="mt-3 inline-block text-accent-text hover:underline">
                      Review budgets
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "profile" ? null : "profile")}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/20 text-accent-text hover:bg-accent/30"
              aria-label="Profile menu"
              aria-expanded={openMenu === "profile"}
            >
              <User className="h-4 w-4" />
            </button>
            {openMenu === "profile" && (
              <div className="card absolute right-0 mt-2 w-48 p-1.5 text-sm">
                <Link
                  href="/settings"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-gray-200 hover:bg-white/5"
                >
                  <Settings className="h-4 w-4" aria-hidden />
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-gray-200 hover:bg-white/5"
                >
                  <LogOut className="h-4 w-4" aria-hidden />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
