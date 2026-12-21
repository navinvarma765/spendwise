export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing Supabase settings. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY: in .env.local when running locally, or under Project Settings > Environment Variables on Vercel. Then restart the dev server, or redeploy on Vercel (these values are fixed at build time)."
    );
  }
  return { url, anonKey };
}
