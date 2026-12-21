import assert from "node:assert/strict";
import { test } from "node:test";
import { isValidTimeZone, monthKey, monthRange, parseMonth, shiftMonth, yearMonthInZone } from "../src/lib/months";

const now = { year: 2026, month: 12 };

test("parseMonth accepts valid months and rejects bad or future input", () => {
  assert.deepEqual(parseMonth("2026-10", now), { year: 2026, month: 10 });
  assert.deepEqual(parseMonth("2026-12", now), now);
  for (const bad of ["2027-01", "2026-13", "2026-00", "26-10", "abc", "", null, undefined, "2026-1", "2026-10-01"]) {
    assert.deepEqual(parseMonth(bad as string, now), now, `fallback for ${String(bad)}`);
  }
});

test("shiftMonth crosses year boundaries both ways", () => {
  assert.deepEqual(shiftMonth({ year: 2026, month: 1 }, -1), { year: 2025, month: 12 });
  assert.deepEqual(shiftMonth({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
  assert.deepEqual(shiftMonth({ year: 2026, month: 12 }, -11), { year: 2026, month: 1 });
  assert.deepEqual(shiftMonth({ year: 2026, month: 3 }, -14), { year: 2025, month: 1 });
});

test("monthRange handles month lengths and leap years", () => {
  assert.deepEqual(monthRange({ year: 2026, month: 12 }), { from: "2026-12-01", to: "2026-12-31" });
  assert.equal(monthRange({ year: 2027, month: 2 }).to, "2027-02-28");
  assert.equal(monthRange({ year: 2028, month: 2 }).to, "2028-02-29");
  assert.equal(monthRange({ year: 2026, month: 4 }).to, "2026-04-30");
  assert.equal(monthKey({ year: 2026, month: 3 }), "2026-03");
});

test("yearMonthInZone uses the visitor's timezone, not the server's", () => {
  // 20:00 UTC on 31 Dec is already 1:30 am on 1 Jan in India
  const instant = new Date("2026-12-31T20:00:00Z");
  assert.deepEqual(yearMonthInZone(instant, "Asia/Kolkata"), { year: 2027, month: 1 });
  assert.deepEqual(yearMonthInZone(instant, "UTC"), { year: 2026, month: 12 });
  assert.deepEqual(yearMonthInZone(instant, "America/Los_Angeles"), { year: 2026, month: 12 });
});

test("isValidTimeZone", () => {
  assert.equal(isValidTimeZone("Asia/Kolkata"), true);
  assert.equal(isValidTimeZone("UTC"), true);
  assert.equal(isValidTimeZone("Not/AZone"), false);
  assert.equal(isValidTimeZone("'; drop table"), false);
});
