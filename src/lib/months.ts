export interface YearMonth {
  year: number;
  month: number; // 1-12
}

export const monthKey = ({ year, month }: YearMonth) => `${year}-${String(month).padStart(2, "0")}`;

export function currentYearMonth(now = new Date()): YearMonth {
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/** Reads ?month=YYYY-MM. Falls back to the current month for anything invalid or in the future. */
export function parseMonth(param: string | null | undefined, current: YearMonth): YearMonth {
  const match = param?.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
  if (!match) return current;
  const parsed = { year: Number(match[1]), month: Number(match[2]) };
  return monthKey(parsed) > monthKey(current) ? current : parsed;
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function monthRange(ym: YearMonth): { from: string; to: string } {
  const lastDay = new Date(Date.UTC(ym.year, ym.month, 0)).getUTCDate();
  const key = monthKey(ym);
  return { from: `${key}-01`, to: `${key}-${String(lastDay).padStart(2, "0")}` };
}

export function monthLabel(ym: YearMonth): string {
  return new Date(Date.UTC(ym.year, ym.month - 1, 1)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function shortMonth(ym: YearMonth): string {
  return new Date(Date.UTC(ym.year, ym.month - 1, 1)).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** The year and month it is right now in a given timezone (not the server's). */
export function yearMonthInZone(date: Date, timeZone: string): YearMonth {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit" }).formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month") };
}
