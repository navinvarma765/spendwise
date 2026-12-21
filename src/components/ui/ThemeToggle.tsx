"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import clsx from "clsx";

const STORAGE_KEY = "spendwise-theme";
type Mode = "dark" | "light";

const OPTIONS: { mode: Mode; label: string; icon: typeof Moon }[] = [
  { mode: "dark", label: "Night", icon: Moon },
  { mode: "light", label: "Morning", icon: Sun },
];

export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("dark");

  useEffect(() => {
    setMode(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  function choose(next: Mode) {
    setMode(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode can block storage. The mode still changes for this visit.
    }
  }

  return (
    <div role="group" aria-label="Night or morning mode" className="flex rounded-full border border-white/10 bg-surface-card p-0.5">
      {OPTIONS.map(({ mode: value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => choose(value)}
          aria-pressed={mode === value}
          aria-label={`${label} mode`}
          className={clsx(
            "flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors",
            mode === value ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
