export type TxType = "income" | "expense";

export interface Category {
  id: string;
  name: string;
  type: TxType;
  color: string;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TxType;
  transaction_date: string; // YYYY-MM-DD
  notes: string | null;
  category_id: string | null;
  categories: { name: string; color: string } | null;
}

export interface MonthlyPoint {
  month: string;
  income: number;
  expense: number;
}

export interface CategorySpend {
  name: string;
  value: number;
  color: string;
}

export interface BudgetItem {
  category: string;
  budget: number;
  spent: number;
}

export interface Summary {
  balance: number;
  income: number;
  expenses: number;
  savings: number;
}

export interface BudgetRowItem {
  id: string;
  categoryId: string;
  name: string;
  color: string;
  budget: number;
  spent: number;
}

export interface BudgetAlert {
  name: string;
  budget: number;
  spent: number;
}
