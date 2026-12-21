"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Copy, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BUDGET_WARNING_RATIO as WARNING_RATIO } from "@/lib/budget-rules";
import { formatINR } from "@/lib/format";
import type { BudgetRowItem, Category } from "@/lib/types";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { BudgetForm } from "./BudgetForm";


interface Props {
  userId: string;
  monthStart: string;
  monthName: string;
  items: BudgetRowItem[];
  expenseCategories: Category[];
  previous: { category_id: string; amount: number }[];
}

export function BudgetsClient({ userId, monthStart, monthName, items, expenseCategories, previous }: Props) {
  const router = useRouter();
  const { notify } = useToast();
  const [editing, setEditing] = useState<BudgetRowItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<BudgetRowItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [copying, setCopying] = useState(false);

  const budgeted = new Set(items.map((item) => item.categoryId));
  const available = expenseCategories.filter((category) => !budgeted.has(category.id));
  const copyable = previous.filter((row) => !budgeted.has(row.category_id));

  const totalBudget = items.reduce((sum, item) => sum + item.budget, 0);
  const totalSpent = items.reduce((sum, item) => sum + item.spent, 0);
  const totalRatio = totalBudget > 0 ? totalSpent / totalBudget : 0;

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      const { error } = await createClient().from("budgets").delete().eq("id", deleting.id);
      if (error) {
        notify("Could not delete the budget. Try again.", "error");
        return;
      }
      notify("Budget deleted.");
      setDeleting(null);
      router.refresh();
    } catch {
      notify("Something went wrong. Check your connection and try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function copyFromLastMonth() {
    if (copyable.length === 0) {
      notify("Nothing to copy. Last month has no budgets that are missing here.", "error");
      return;
    }
    setCopying(true);
    try {
      const rows = copyable.map((row) => ({
        user_id: userId,
        category_id: row.category_id,
        amount: row.amount,
        month: monthStart,
      }));
      const { error } = await createClient()
        .from("budgets")
        .upsert(rows, { onConflict: "user_id,category_id,month", ignoreDuplicates: true });
      if (error) {
        notify("Could not copy last month's budgets. Try again.", "error");
        return;
      }
      notify(`Copied ${rows.length} ${rows.length === 1 ? "budget" : "budgets"} from last month.`);
      router.refresh();
    } catch {
      notify("Something went wrong. Check your connection and try again.", "error");
    } finally {
      setCopying(false);
    }
  }

  function saved() {
    setEditing(null);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Budgets</h1>
          <p className="text-sm text-gray-400">Monthly spending limits for {monthName}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {copyable.length > 0 && (
            <button type="button" onClick={copyFromLastMonth} disabled={copying} className="btn-ghost">
              {copying ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              Copy from last month
            </button>
          )}
          <button type="button" onClick={() => setEditing("new")} disabled={available.length === 0} className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden />
            Add budget
          </button>
        </div>
      </div>

      {expenseCategories.length === 0 && (
        <p className="card p-4 text-sm text-gray-300">
          You need an expense category first.{" "}
          <Link href="/categories" className="text-accent-text hover:underline">
            Create one
          </Link>
          , then set a limit for it here.
        </p>
      )}
      {expenseCategories.length > 0 && available.length === 0 && items.length > 0 && (
        <p className="text-xs text-gray-500">Every expense category already has a budget for this month.</p>
      )}

      {items.length > 0 && (
        <section className="card p-5" aria-label="Month summary">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-gray-400">Total budget</p>
              <p className="text-xl font-semibold">{formatINR(totalBudget)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Spent so far</p>
              <p className="text-xl font-semibold">{formatINR(totalSpent)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">{totalSpent > totalBudget ? "Over by" : "Remaining"}</p>
              <p className={`text-xl font-semibold ${totalSpent > totalBudget ? "text-expense" : "text-income"}`}>
                {formatINR(Math.abs(totalBudget - totalSpent))}
              </p>
            </div>
          </div>
          <div
            className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.round(totalRatio * 100))}
            aria-label="Total budget used"
          >
            <div
              className={`h-full rounded-full ${totalRatio > 1 ? "bg-expense" : totalRatio >= WARNING_RATIO ? "bg-orange-400" : "bg-income"}`}
              style={{ width: `${Math.min(100, totalRatio * 100)}%` }}
            />
          </div>
        </section>
      )}

      {items.length === 0 ? (
        <section className="card px-4 py-14 text-center" aria-label="Budgets">
          <p className="font-medium">No budgets for {monthName}</p>
          <p className="mt-1 text-sm text-gray-400">
            Set a limit for a category and SpendWise will warn you as you get close to it.
          </p>
        </section>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2" aria-label="Budgets">
          {items.map((item) => {
            const ratio = item.spent / item.budget;
            const over = ratio > 1;
            const warning = !over && ratio >= WARNING_RATIO;
            const remaining = item.budget - item.spent;
            const barColor = over ? "bg-expense" : warning ? "bg-orange-400" : "bg-income";
            return (
              <li key={item.id} className="card p-5">
                <div className="flex items-center gap-3">
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: item.color }} aria-hidden />
                  <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{item.name}</h2>
                  {(over || warning) && (
                    <AlertTriangle
                      className={`h-4 w-4 ${over ? "text-expense" : "text-orange-400"}`}
                      aria-label={over ? "Over budget" : "Close to the limit"}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className="rounded-lg p-2.5 text-gray-400 hover:bg-white/5 hover:text-white"
                    aria-label={`Edit ${item.name} budget`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(item)}
                    className="rounded-lg p-2.5 text-gray-400 hover:bg-white/5 hover:text-expense"
                    aria-label={`Delete ${item.name} budget`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-4 flex items-end justify-between text-sm">
                  <span className="text-gray-400">
                    <span className="text-lg font-semibold text-white">{formatINR(item.spent)}</span> of {formatINR(item.budget)}
                  </span>
                  <span className="text-gray-400">{Math.round(ratio * 100)}%</span>
                </div>
                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, Math.round(ratio * 100))}
                  aria-label={`${item.name} budget used`}
                >
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
                </div>
                <p className={`mt-2 text-xs ${over ? "text-expense" : "text-gray-500"}`}>
                  {over ? `${formatINR(Math.abs(remaining))} over budget` : `${formatINR(remaining)} left`}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={editing !== null} title={editing && editing !== "new" ? "Edit budget" : "Add budget"} onClose={() => setEditing(null)}>
        {editing !== null && (
          <BudgetForm
            userId={userId}
            monthStart={monthStart}
            categories={available}
            initial={editing === "new" ? null : editing}
            onSaved={saved}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete budget?"
        message={deleting ? `The ${formatINR(deleting.budget)} limit for ${deleting.name} in ${monthName} will be removed. Your transactions are not affected.` : ""}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
