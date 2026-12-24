import { getSupabaseEnv } from "./env";

export type OAuthProvider = "google" | "github" | "facebook";

/** True when the settings returned by Supabase say this login method is switched on. */
export function providerEnabledIn(settings: unknown, provider: OAuthProvider): boolean {
  const external = (settings as { external?: Record<string, boolean> } | null)?.external;
  return external?.[provider] === true;
}

/**
 * Asks Supabase which social logins are enabled, so a provider that has not been set up
 * shows a friendly message instead of a raw error page.
 */
export async function isProviderEnabled(provider: OAuthProvider): Promise<boolean> {
  const { url, anonKey } = getSupabaseEnv();
  const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } });
  if (!response.ok) throw new Error("Could not read login settings");
  return providerEnabledIn(await response.json(), provider);
}
