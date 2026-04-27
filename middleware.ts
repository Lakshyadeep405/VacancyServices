import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Middleware: Missing Supabase environment variables");
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return request.cookies.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        request.cookies.set({ name, value, ...options });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        response.cookies.set({ name, value, ...options });
      },
      remove(name: string, options: CookieOptions) {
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

  try {
    // 1. Refresh session
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const url = request.nextUrl.clone();
    const path = url.pathname;

    // 2. Route Definitions
    const isAuthPage = path === "/login" || path === "/signup";
    const isPublicPage =
      path === "/" ||
      isAuthPage ||
      path === "/verify-email" ||
      path.startsWith("/auth/callback") ||
      path.startsWith("/api/");

    // 3. Protection Logic
    if (!user) {
      // Redirect unauthenticated users to login if trying to access protected routes
      if (!isPublicPage) {
        return NextResponse.redirect(new URL("/login", request.url));
      }
      return response;
    }

    // 4. Authenticated User Logic
    // First check user_metadata for role (cached, no DB hit)
    let role = user.user_metadata?.role;

    // Only query DB if role is not in metadata (fallback)
    if (!role) {
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .single();

      if (userError) {
        console.error("Middleware: Failed to fetch user role", userError.message);
      }
      role = userData?.role;
    }

    // Visiting /login or /signup while logged in -> redirect based on role
    if (isAuthPage) {
      if (role === "recruiter") {
        return NextResponse.redirect(new URL("/recruiter", request.url));
      }
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Role-based Path Protection
    if (role === "candidate") {
      // Restricted from /recruiter/*
      if (path.startsWith("/recruiter")) {
        return NextResponse.redirect(new URL("/", request.url));
      }
    } else if (role === "recruiter") {
      // Restricted from /dashboard, /onboarding, /saved-jobs, /profile, /jobs/*
      const recruiterRestricted = ["/dashboard", "/onboarding", "/saved-jobs", "/profile"];
      if (recruiterRestricted.includes(path) || path.startsWith("/jobs/")) {
        return NextResponse.redirect(new URL("/recruiter", request.url));
      }
    }

    return response;
  } catch (err) {
    console.error("Middleware error:", err);
    return response;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
