"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { filtersToSearch, hasActiveFilters, type TxFilters } from "@/lib/filters";
import { formatFullDate, formatINR } from "@/lib/format";
import type { Category, Transaction } from "@/lib/types";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { TransactionForm } from "./TransactionForm";

interface Props {
  userId: string;
  transactions: Transaction[];
  categories: Category[];
  total: number;
  pageSize: number;
  filters: TxFilters;
}

export function TransactionsClient({ userId, transactions, categories, total, pageSize, filters }: Props) {
  const router = useRouter();
  const { notify } = useToast();
  const [search, setSearch] = useState(filters.q);
  const [editing, setEditing] = useState<Transaction | "new" | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const active = hasActiveFilters(filters);

  function go(patch: Partial<TxFilters>) {
    router.replace(`/transactions${filtersToSearch({ ...filters, ...patch, page: patch.page ?? 1 })}`);
  }

  useEffect(() => {
    if (search.trim() === filters.q) return;
    const timer = setTimeout(() => go({ q: search.trim() }), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function clearFilters() {
    setSearch("");
    router.replace("/transactions");
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const { error } = await createClient().from("transactions").delete().eq("id", deleting.id);
      if (error) {
        notify("Could not delete the transaction. Try again.", "error");
        return;
      }
      notify("Transaction deleted.");
      setDeleting(null);
      router.refresh();
    } catch {
      notify("Something went wrong. Check your connection and try again.", "error");
    } finally {
      setDeleteBusy(false);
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
          <h1 className="text-xl font-semibold">Transactions</h1>
          <p className="text-sm text-gray-400">
            {total} {total === 1 ? "transaction" : "transactions"}
            {active ? " match your filters" : ""}
          </p>
        </div>
        <button type="button" onClick={() => setEditing("new")} className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden />
          Add transaction
        </button>
      </div>

      <section className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6" aria-label="Filters">
        <div className="relative sm:col-span-2">
          <label htmlFor="tx-search" className="sr-only">
            Search by title
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden />
          <input
            id="tx-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title"
            maxLength={100}
            className="input pl-9"
          />
        </div>
        <div>
          <label htmlFor="tx-type" className="sr-only">
            Type
          </label>
          <select id="tx-type" value={filters.type} onChange={(event) => go({ type: event.target.value as TxFilters["type"] })} className="input">
            <option value="">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
        <div>
          <label htmlFor="tx-category" className="sr-only">
            Category
          </label>
          <select id="tx-category" value={filters.category} onChange={(event) => go({ category: event.target.value })} className="input">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name} ({category.type})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tx-from" className="sr-only">
            From date
          </label>
          <input id="tx-from" type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => go({ from: event.target.value })} className="input" title="From date" />
        </div>
        <div>
          <label htmlFor="tx-to" className="sr-only">
            To date
          </label>
          <input id="tx-to" type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => go({ to: event.target.value })} className="input" title="To date" />
        </div>
        {active && (
          <button type="button" onClick={clearFilters} className="btn-ghost sm:col-span-2 lg:col-span-6 lg:justify-self-start">
            <X className="h-4 w-4" aria-hidden />
            Clear filters
          </button>
        )}
      </section>

      <section className="card p-2 sm:p-4" aria-label="Transaction list">
        {transactions.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <p className="font-medium">{active ? "No transactions match your filters" : "No transactions yet"}</p>
            <p className="mt-1 text-sm text-gray-400">
              {active ? "Try a different search or clear the filters." : "Add your first income or expense to get started."}
            </p>
            {!active && (
              <button type="button" onClick={() => setEditing("new")} className="btn-primary mt-5">
                <Plus className="h-4 w-4" aria-hidden />
                Add transaction
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-white/5">
            {transactions.map((tx) => {
              const isIncome = tx.type === "income";
              return (
                <li key={tx.id} className="flex items-center gap-3 px-2 py-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: tx.categories?.color ?? "#64748B" }}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{tx.title}</p>
                    <p className="truncate text-xs text-gray-400">
                      {tx.categories?.name ?? "Uncategorised"} · {formatFullDate(tx.transaction_date)}
                      {tx.notes ? ` · ${tx.notes}` : ""}
                    </p>
                  </div>
                  <span className={`shrink-0 text-sm font-semibold ${isIncome ? "text-income" : "text-expense"}`}>
                    {isIncome ? "+" : "-"}
                    {formatINR(tx.amount)}
                  </span>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(tx)}
                      className="rounded-lg p-2.5 text-gray-400 hover:bg-white/5 hover:text-white"
                      aria-label={`Edit ${tx.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(tx)}
                      className="rounded-lg p-2.5 text-gray-400 hover:bg-white/5 hover:text-expense"
                      aria-label={`Delete ${tx.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {totalPages > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
          {filters.page > 1 ? (
            <Link href={`/transactions${filtersToSearch({ ...filters, page: filters.page - 1 })}`} className="btn-ghost">
              <ChevronLeft className="h-4 w-4" aria-hidden />
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-gray-400">
            Page {filters.page} of {totalPages}
          </span>
          {filters.page < totalPages ? (
            <Link href={`/transactions${filtersToSearch({ ...filters, page: filters.page + 1 })}`} className="btn-ghost">
              Next
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      <Modal open={editing !== null} title={editing && editing !== "new" ? "Edit transaction" : "Add transaction"} onClose={() => setEditing(null)}>
        {editing !== null && (
          <TransactionForm
            userId={userId}
            categories={categories}
            initial={editing === "new" ? null : editing}
            onSaved={saved}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete transaction?"
        message={deleting ? `"${deleting.title}" for ${formatINR(deleting.amount)} will be removed permanently. This can not be undone.` : ""}
        confirmLabel="Delete"
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
