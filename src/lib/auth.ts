/** Only allow redirects to paths inside this app. */
export function safeNextPath(next: string | undefined | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/dashboard";
}
