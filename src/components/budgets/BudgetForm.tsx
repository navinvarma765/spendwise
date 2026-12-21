"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { budgetSchema, firstErrors } from "@/lib/validation";
import { Field, SelectField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/ToastProvider";
import type { BudgetRowItem, Category } from "@/lib/types";

interface BudgetFormProps {
  userId: string;
  monthStart: string; // YYYY-MM-01
  categories: Category[]; // expense categories without a budget yet
  initial: BudgetRowItem | null;
  onSaved: () => void;
  onCancel: () => void;
}

export function BudgetForm({ userId, monthStart, categories, initial, onSaved, onCancel }: BudgetFormProps) {
  const { notify } = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const form = new FormData(event.currentTarget);
    const parsed = budgetSchema.safeParse({
      categoryId: initial?.categoryId ?? form.get("categoryId") ?? "",
      amount: form.get("amount") ?? "",
    });
    if (!parsed.success) return setErrors(firstErrors(parsed.error));
    setErrors({});

    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = initial
        ? await supabase.from("budgets").update({ amount: parsed.data.amount }).eq("id", initial.id)
        : await supabase.from("budgets").insert({
            user_id: userId,
            category_id: parsed.data.categoryId,
            amount: parsed.data.amount,
            month: monthStart,
          });
      if (error) {
        if (error.code === "23505") setErrors({ categoryId: "This category already has a budget for this month." });
        else notify("Could not save the budget. Try again.", "error");
        return;
      }
      notify(initial ? "Budget updated." : "Budget added.");
      onSaved();
    } catch {
      notify("Something went wrong. Check your connection and try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {initial ? (
        <Field label="Category" name="categoryName" value={initial.name} readOnly />
      ) : (
        <SelectField label="Category" name="categoryId" defaultValue="" error={errors.categoryId} disabled={saving}>
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>
      )}
      <Field
        label="Monthly limit (₹)"
        name="amount"
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        defaultValue={initial?.budget}
        error={errors.amount}
        disabled={saving}
      />
      <div className="flex justify-end gap-3 pt-1">
        <button type="button" onClick={onCancel} disabled={saving} className="btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {initial ? "Save changes" : "Add budget"}
        </button>
      </div>
    </form>
  );
}
