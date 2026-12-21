import type { TxType } from "./types";

export interface TxFilters {
  q: string;
  type: "" | TxType;
  category: string;
  from: string;
  to: string;
  page: number;
}

type Params = Record<string, string | string[] | undefined>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export function parseFilters(params: Params): TxFilters {
  const type = first(params.type);
  const category = first(params.category);
  const from = first(params.from);
  const to = first(params.to);
  const page = Number.parseInt(first(params.page), 10);
  return {
    q: first(params.q).trim().slice(0, 100),
    type: type === "income" || type === "expense" ? type : "",
    category: UUID.test(category) ? category : "",
    from: DATE.test(from) ? from : "",
    to: DATE.test(to) ? to : "",
    page: Number.isFinite(page) && page >= 1 && page <= 10000 ? page : 1,
  };
}

export function filtersToSearch(filters: TxFilters): string {
  const search = new URLSearchParams();
  if (filters.q) search.set("q", filters.q);
  if (filters.type) search.set("type", filters.type);
  if (filters.category) search.set("category", filters.category);
  if (filters.from) search.set("from", filters.from);
  if (filters.to) search.set("to", filters.to);
  if (filters.page > 1) search.set("page", String(filters.page));
  const text = search.toString();
  return text ? `?${text}` : "";
}

export function hasActiveFilters(filters: TxFilters): boolean {
  return Boolean(filters.q || filters.type || filters.category || filters.from || filters.to);
}

/** Escape LIKE wildcards so user text is matched literally. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}
