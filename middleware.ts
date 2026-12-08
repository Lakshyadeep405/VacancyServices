import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Personal-use mode: bypass multi-tenant login/signup gates and route straight through
  const isPersonalMode = process.env.PERSONAL_MODE !== "false";
  if (isPersonalMode) {
    if (path === "/login" || path === "/signup") {
      return NextResponse.redirect(new URL("/autopilot", request.url));
    }
    if (path.startsWith("/recruiter")) {
      return NextResponse.redirect(new URL("/jobs", request.url));
    }
    return NextResponse.next();
  }

  // Handle Supabase email verification / OAuth code redirects landing on root or other pages
  const code = request.nextUrl.searchParams.get("code");
  if (code && !path.startsWith("/auth/callback")) {
    const callbackUrl = new URL("/auth/callback", request.url);
    request.nextUrl.searchParams.forEach((val, key) => {
      callbackUrl.searchParams.set(key, val);
    });
    return NextResponse.redirect(callbackUrl);
  }

  // 1. Route Definitions
  const isAuthPage = path === "/login" || path === "/signup";
  const isPublicPage =
    path === "/" ||
    path.startsWith("/jobs") ||
    path === "/terms" ||
    path === "/terms-and-conditions" ||
    path === "/privacy" ||
    path === "/refund-policy" ||
    path === "/cancellation-policy" ||
    path === "/cancellation-and-refund-policy" ||
    isAuthPage ||
    path === "/verify-email" ||
    path.startsWith("/auth/callback") ||
    path.startsWith("/api/");

  // Fast check: if no Supabase auth cookie exists, user is not logged in
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));

  if (!hasAuthCookie) {
    if (!isPublicPage) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  try {
    const { createServerClient } = await import("@supabase/ssr");
    let response = NextResponse.next({
      request: {
        headers: request.headers,
      },
    });

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: any) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: any) {
          request.cookies.set({ name, value: "", ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    });

    const { data: { user } } = await supabase.auth.getUser();

    // Helper to return a redirect response while copying over all session cookies
    const redirectWithCookies = (targetPath: string) => {
      if (path === targetPath) {
        return response;
      }
      const redirectResp = NextResponse.redirect(new URL(targetPath, request.url));
      response.cookies.getAll().forEach((c) => {
        redirectResp.cookies.set(c.name, c.value);
      });
      return redirectResp;
    };

    if (!user) {
      if (!isPublicPage) {
        const redirectResp = NextResponse.redirect(new URL("/login", request.url));
        // Clear all stale sb- cookies to break infinite redirect loops
        request.cookies.getAll().forEach((c) => {
          if (c.name.startsWith("sb-")) {
            redirectResp.cookies.delete(c.name);
          }
        });
        return redirectResp;
      }
      return response;
    }

    let role = user.user_metadata?.role;

    if (path.startsWith("/recruiter")) {
      return NextResponse.redirect(new URL("/jobs", request.url));
    }

    if (isAuthPage) {
      return redirectWithCookies("/dashboard");
    }

    return response;
  } catch (err) {
    console.error("Middleware error:", err);
    return NextResponse.next();
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
