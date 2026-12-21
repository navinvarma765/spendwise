import { cookies } from "next/headers";
import { isValidTimeZone, yearMonthInZone, type YearMonth } from "./months";

export const TIMEZONE_COOKIE = "sw-tz";

/**
 * The current month in the visitor's own timezone. The browser saves its timezone in a
 * cookie, so a user in India does not see "last month" just after midnight on the 1st.
 * The very first visit has no cookie yet and falls back to UTC.
 */
export function getServerYearMonth(): YearMonth {
  const saved = cookies().get(TIMEZONE_COOKIE)?.value;
  const timeZone = saved && isValidTimeZone(saved) ? saved : "UTC";
  return yearMonthInZone(new Date(), timeZone);
}
