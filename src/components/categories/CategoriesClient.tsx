"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Category } from "@/lib/types";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { CategoryForm } from "./CategoryForm";

export function CategoriesClient({ userId, categories }: { userId: string; categories: Category[] }) {
  const router = useRouter();
  const { notify } = useToast();
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      const { error } = await createClient().from("categories").delete().eq("id", deleting.id);
      if (error) {
        notify("Could not delete the category. Try again.", "error");
        return;
      }
      notify("Category deleted.");
      setDeleting(null);
      router.refresh();
    } catch {
      notify("Something went wrong. Check your connection and try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  function saved() {
    setEditing(null);
    router.refresh();
  }

  const groups = [
    { title: "Expense categories", items: categories.filter((c) => c.type === "expense") },
    { title: "Income categories", items: categories.filter((c) => c.type === "income") },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Categories</h1>
          <p className="text-sm text-gray-400">Group your transactions so charts and budgets make sense.</p>
        </div>
        <button type="button" onClick={() => setEditing("new")} className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden />
          Add category
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map(({ title, items }) => (
          <section key={title} className="card p-5" aria-label={title}>
            <h2 className="text-base font-semibold">{title}</h2>
            {items.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">None yet. Add one to start sorting transactions.</p>
            ) : (
              <ul className="mt-3 divide-y divide-white/5">
                {items.map((category) => (
                  <li key={category.id} className="flex items-center gap-3 py-3">
                    <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: category.color }} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{category.name}</span>
                    <button
                      type="button"
                      onClick={() => setEditing(category)}
                      className="rounded-lg p-2.5 text-gray-400 hover:bg-white/5 hover:text-white"
                      aria-label={`Edit ${category.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(category)}
                      className="rounded-lg p-2.5 text-gray-400 hover:bg-white/5 hover:text-expense"
                      aria-label={`Delete ${category.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <Modal open={editing !== null} title={editing && editing !== "new" ? "Edit category" : "Add category"} onClose={() => setEditing(null)}>
        {editing !== null && (
          <CategoryForm userId={userId} initial={editing === "new" ? null : editing} onSaved={saved} onCancel={() => setEditing(null)} />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete category?"
        message={
          deleting
            ? `"${deleting.name}" will be removed. Its transactions are kept but become Uncategorised, and any budgets for it are deleted.`
            : ""
        }
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
