import assert from "node:assert/strict";
import { test } from "node:test";
import { providerEnabledIn } from "../src/lib/supabase/providers";

test("providerEnabledIn reads the Supabase settings safely", () => {
  const settings = { external: { email: true, google: true, github: false } };
  assert.equal(providerEnabledIn(settings, "google"), true);
  assert.equal(providerEnabledIn(settings, "github"), false);
  assert.equal(providerEnabledIn(settings, "facebook"), false); // missing means off
  assert.equal(providerEnabledIn(null, "google"), false);
  assert.equal(providerEnabledIn({}, "google"), false);
  assert.equal(providerEnabledIn("oops", "google"), false);
});
