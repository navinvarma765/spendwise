"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import clsx from "clsx";
import { createClient } from "@/lib/supabase/client";
import { CATEGORY_COLORS, categorySchema, firstErrors } from "@/lib/validation";
import { Field, SelectField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/ToastProvider";
import type { Category, TxType } from "@/lib/types";

interface CategoryFormProps {
  userId: string;
  initial: Category | null;
  onSaved: () => void;
  onCancel: () => void;
}

export function CategoryForm({ userId, initial, onSaved, onCancel }: CategoryFormProps) {
  const { notify } = useToast();
  const [color, setColor] = useState(initial?.color ?? CATEGORY_COLORS[5]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const form = new FormData(event.currentTarget);
    const parsed = categorySchema.safeParse({
      name: form.get("name") ?? "",
      type: initial?.type ?? form.get("type"),
      color,
    });
    if (!parsed.success) return setErrors(firstErrors(parsed.error));
    setErrors({});

    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = initial
        ? await supabase.from("categories").update({ name: parsed.data.name, color: parsed.data.color }).eq("id", initial.id)
        : await supabase.from("categories").insert({ ...parsed.data, user_id: userId });
      if (error) {
        if (error.code === "23505") setErrors({ name: "You already have a category with this name and type." });
        else notify("Could not save the category. Try again.", "error");
        return;
      }
      notify(initial ? "Category updated." : "Category added.");
      onSaved();
    } catch {
      notify("Something went wrong. Check your connection and try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Field label="Name" name="name" defaultValue={initial?.name} maxLength={40} error={errors.name} disabled={saving} />
      <SelectField
        label="Type"
        name="type"
        defaultValue={initial?.type ?? "expense"}
        disabled={saving || initial !== null}
        hint={initial ? "The type can not be changed after creating a category." : undefined}
        error={errors.type}
      >
        {(["expense", "income"] as TxType[]).map((value) => (
          <option key={value} value={value}>
            {value === "expense" ? "Expense" : "Income"}
          </option>
        ))}
      </SelectField>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-gray-200">Color</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setColor(value)}
              disabled={saving}
              aria-label={`Color ${value}`}
              aria-pressed={color === value}
              className={clsx(
                "flex h-8 w-8 items-center justify-center rounded-full ring-offset-2 ring-offset-surface-card",
                color === value && "ring-2 ring-white"
              )}
              style={{ background: value }}
            >
              {color === value && <Check className="h-4 w-4 text-on-accent" aria-hidden />}
            </button>
          ))}
        </div>
        {errors.color && <p className="mt-1.5 text-xs text-expense">{errors.color}</p>}
      </fieldset>

      <div className="flex justify-end gap-3 pt-1">
        <button type="button" onClick={onCancel} disabled={saving} className="btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {initial ? "Save changes" : "Add category"}
        </button>
      </div>
    </form>
  );
}
