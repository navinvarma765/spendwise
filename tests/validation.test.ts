import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetSchema, categorySchema, firstErrors, loginSchema, profileSchema, registerSchema, transactionSchema } from "../src/lib/validation";

const UUID = "123e4567-e89b-42d3-a456-426614174000";
const validTx = { type: "expense", title: "Lunch", amount: "250.50", categoryId: "", date: "2026-12-19", notes: "" };

test("registerSchema", () => {
  const good = { fullName: "Navin", email: "  Navin@Example.com ", password: "abcdefg1", confirmPassword: "abcdefg1" };
  const parsed = registerSchema.safeParse(good);
  assert.ok(parsed.success);
  assert.equal(parsed.data.email, "navin@example.com");

  const errors = (input: object) => {
    const r = registerSchema.safeParse({ ...good, ...input });
    return r.success ? {} : firstErrors(r.error);
  };
  assert.ok(errors({ password: "short1", confirmPassword: "short1" }).password);
  assert.ok(errors({ password: "12345678", confirmPassword: "12345678" }).password);
  assert.ok(errors({ password: "abcdefgh", confirmPassword: "abcdefgh" }).password);
  assert.equal(errors({ confirmPassword: "different1" }).confirmPassword, "Passwords do not match.");
  assert.ok(errors({ email: "not-an-email" }).email);
  assert.ok(errors({ fullName: "A" }).fullName);
  assert.ok(errors({ fullName: "x".repeat(61) }).fullName);
});

test("loginSchema and profileSchema", () => {
  assert.ok(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success);
  assert.ok(!loginSchema.safeParse({ email: "a@b.co", password: "" }).success);
  assert.ok(profileSchema.safeParse({ fullName: "  Navin  " }).success);
  assert.ok(!profileSchema.safeParse({ fullName: " " }).success);
});

test("transactionSchema amounts", () => {
  const amount = (value: unknown) => transactionSchema.safeParse({ ...validTx, amount: value });
  assert.ok(amount("250.50").success);
  assert.ok(amount("1").success);
  assert.ok(amount(99999999).success);
  for (const bad of ["0", "-5", "", "abc", "1.234", "100000001", "NaN"]) {
    assert.ok(!amount(bad).success, `amount ${JSON.stringify(bad)} should be rejected`);
  }
});

test("transactionSchema other fields", () => {
  assert.ok(transactionSchema.safeParse(validTx).success);
  assert.ok(!transactionSchema.safeParse({ ...validTx, type: "transfer" }).success);
  assert.ok(!transactionSchema.safeParse({ ...validTx, title: "   " }).success);
  assert.ok(!transactionSchema.safeParse({ ...validTx, title: "x".repeat(101) }).success);
  assert.ok(!transactionSchema.safeParse({ ...validTx, date: "19-12-2026" }).success);
  assert.ok(!transactionSchema.safeParse({ ...validTx, date: "2026-13-45" }).success);
  assert.ok(!transactionSchema.safeParse({ ...validTx, notes: "n".repeat(501) }).success);
});

test("budgetSchema and categorySchema", () => {
  assert.ok(budgetSchema.safeParse({ categoryId: UUID, amount: "5000" }).success);
  assert.ok(!budgetSchema.safeParse({ categoryId: "", amount: "5000" }).success);
  assert.ok(!budgetSchema.safeParse({ categoryId: UUID, amount: "0" }).success);
  assert.ok(categorySchema.safeParse({ name: "Pets", type: "expense", color: "#14B8A6" }).success);
  assert.ok(!categorySchema.safeParse({ name: "Pets", type: "expense", color: "teal" }).success);
  assert.ok(!categorySchema.safeParse({ name: "", type: "income", color: "#14B8A6" }).success);
  assert.ok(!categorySchema.safeParse({ name: "Pets", type: "other", color: "#14B8A6" }).success);
});

test("forgot and reset password schemas", async () => {
  const { forgotPasswordSchema, resetPasswordSchema } = await import("../src/lib/validation");
  assert.ok(forgotPasswordSchema.safeParse({ email: "a@b.co" }).success);
  assert.ok(!forgotPasswordSchema.safeParse({ email: "nope" }).success);
  assert.ok(resetPasswordSchema.safeParse({ password: "abcdefg1", confirmPassword: "abcdefg1" }).success);
  assert.ok(!resetPasswordSchema.safeParse({ password: "abcdefg1", confirmPassword: "abcdefg2" }).success);
  assert.ok(!resetPasswordSchema.safeParse({ password: "short1", confirmPassword: "short1" }).success);
  assert.ok(!resetPasswordSchema.safeParse({ password: "onlyletters", confirmPassword: "onlyletters" }).success);
});
