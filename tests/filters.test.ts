import assert from "node:assert/strict";
import { test } from "node:test";
import { escapeLike, filtersToSearch, hasActiveFilters, parseFilters } from "../src/lib/filters";

const UUID = "123e4567-e89b-42d3-a456-426614174000";

test("parseFilters keeps valid values", () => {
  const f = parseFilters({ q: "  food  ", type: "expense", category: UUID, from: "2026-12-01", to: "2026-12-31", page: "3" });
  assert.deepEqual(f, { q: "food", type: "expense", category: UUID, from: "2026-12-01", to: "2026-12-31", page: 3 });
});

test("parseFilters drops invalid values instead of passing them to the database", () => {
  const f = parseFilters({ q: "x".repeat(300), type: "transfer", category: "1 or 1=1", from: "yesterday", to: "2026-1-1", page: "-4" });
  assert.equal(f.q.length, 100);
  assert.equal(f.type, "");
  assert.equal(f.category, "");
  assert.equal(f.from, "");
  assert.equal(f.to, "");
  assert.equal(f.page, 1);
  assert.equal(parseFilters({ page: "abc" }).page, 1);
  assert.equal(parseFilters({ page: "99999" }).page, 1);
  assert.equal(parseFilters({ q: ["a", "b"] }).q, "a");
});

test("filtersToSearch omits empty values and page 1", () => {
  assert.equal(filtersToSearch(parseFilters({})), "");
  assert.equal(filtersToSearch({ ...parseFilters({}), q: "tea & coffee", page: 2 }), "?q=tea+%26+coffee&page=2");
  const round = parseFilters(Object.fromEntries(new URLSearchParams(filtersToSearch({ ...parseFilters({}), type: "income", from: "2026-01-01" }))));
  assert.equal(round.type, "income");
  assert.equal(round.from, "2026-01-01");
});

test("hasActiveFilters ignores the page number", () => {
  assert.equal(hasActiveFilters(parseFilters({ page: "4" })), false);
  assert.equal(hasActiveFilters(parseFilters({ q: "a" })), true);
});

test("escapeLike makes wildcards literal", () => {
  assert.equal(escapeLike("50%_off\\"), "50\\%\\_off\\\\");
  assert.equal(escapeLike("plain"), "plain");
});
