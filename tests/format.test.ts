import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCompactINR, formatFullDate, formatINR, formatShortDate } from "../src/lib/format";

test("formatINR uses Indian digit grouping and keeps paise only when present", () => {
  assert.equal(formatINR(186400), "₹1,86,400");
  assert.equal(formatINR(1250000), "₹12,50,000");
  assert.equal(formatINR(640.5), "₹640.50");
  assert.equal(formatINR(0), "₹0");
  assert.equal(formatINR(-2500), "-₹2,500");
});

test("formatCompactINR", () => {
  assert.equal(formatCompactINR(500), "₹500");
  assert.equal(formatCompactINR(42350), "₹42k");
  assert.equal(formatCompactINR(150000), "₹1.5L");
});

test("dates are formatted from the plain date, with no timezone shift", () => {
  assert.equal(formatShortDate("2026-12-01"), "1 Dec");
  assert.equal(formatFullDate("2026-01-31"), "31 Jan 2026");
});
