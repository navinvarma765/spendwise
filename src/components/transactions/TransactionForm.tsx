"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import clsx from "clsx";
import { createClient } from "@/lib/supabase/client";
import { firstErrors, transactionSchema } from "@/lib/validation";
import { Field, SelectField, TextareaField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/ToastProvider";
import type { Category, Transaction, TxType } from "@/lib/types";

interface TransactionFormProps {
  userId: string;
  categories: Category[];
  initial: Transaction | null;
  onSaved: () => void;
  onCancel: () => void;
}

export function TransactionForm({ userId, categories, initial, onSaved, onCancel }: TransactionFormProps) {
  const { notify } = useToast();
  const [type, setType] = useState<TxType>(initial?.type ?? "expense");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const options = categories.filter((category) => category.type === type);
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the user's timezone

  function changeType(next: TxType) {
    setType(next);
    setCategoryId("");
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const form = new FormData(event.currentTarget);
    const parsed = transactionSchema.safeParse({
      type,
      title: form.get("title") ?? "",
      amount: form.get("amount") ?? "",
      categoryId,
      date: form.get("date") ?? "",
      notes: form.get("notes") ?? "",
    });
    if (!parsed.success) return setErrors(firstErrors(parsed.error));
    const data = parsed.data;

    if (data.categoryId && !options.some((category) => category.id === data.categoryId)) {
      return setErrors({ categoryId: "Pick a category that matches the type." });
    }
    setErrors({});

    const row = {
      title: data.title,
      amount: data.amount,
      type: data.type,
      category_id: data.categoryId || null,
      transaction_date: data.date,
      notes: data.notes || null,
    };

    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = initial
        ? await supabase.from("transactions").update(row).eq("id", initial.id)
        : await supabase.from("transactions").insert({ ...row, user_id: userId });
      if (error) {
        notify("Could not save the transaction. Try again.", "error");
        return;
      }
      notify(initial ? "Transaction updated." : type === "income" ? "Income added." : "Expense added.");
      onSaved();
    } catch {
      notify("Something went wrong. Check your connection and try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="flex rounded-xl border border-white/10 p-0.5" role="group" aria-label="Transaction type">
        {(["expense", "income"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => changeType(value)}
            aria-pressed={type === value}
            disabled={saving}
            className={clsx(
              "flex-1 rounded-lg py-2 text-sm font-medium capitalize transition-colors",
              type === value ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
            )}
          >
            {value}
          </button>
        ))}
      </div>

      <Field label="Title" name="title" defaultValue={initial?.title} maxLength={100} error={errors.title} disabled={saving} />
      <Field
        label="Amount (₹)"
        name="amount"
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        defaultValue={initial?.amount}
        error={errors.amount}
        disabled={saving}
      />
      <SelectField
        label="Category"
        name="categoryId"
        value={categoryId}
        onChange={(event) => setCategoryId(event.target.value)}
        error={errors.categoryId}
        disabled={saving}
      >
        <option value="">Uncategorised</option>
        {options.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </SelectField>
      <Field label="Date" name="date" type="date" defaultValue={initial?.transaction_date ?? today} error={errors.date} disabled={saving} />
      <TextareaField label="Notes (optional)" name="notes" defaultValue={initial?.notes ?? ""} maxLength={500} error={errors.notes} disabled={saving} />

      <div className="flex justify-end gap-3 pt-1">
        <button type="button" onClick={onCancel} disabled={saving} className="btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {initial ? "Save changes" : "Add transaction"}
        </button>
      </div>
    </form>
  );
}
