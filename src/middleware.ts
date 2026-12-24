import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

const AUTH_PAGES = ["/login", "/register", "/forgot-password"];
// /reset-password is not listed: it needs the short-lived session from the email link.
const PUBLIC_PATHS = [...AUTH_PAGES, "/auth/callback", "/auth/reset"];

export async function middleware(request: NextRequest) {
  let env;
  try {
    env = getSupabaseEnv();
  } catch (error) {
    return new NextResponse((error as Error).message, { status: 500 });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getUser() checks the session with Supabase, unlike getSession() which only reads the cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  function redirectTo(path: string, search = "") {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = search;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  if (!user && !isPublic) {
    const next = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return redirectTo("/login", next);
  }
  if (user && AUTH_PAGES.includes(pathname)) {
    return redirectTo("/dashboard");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
