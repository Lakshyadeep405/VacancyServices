import { createBrowserClient, createServerClient, type CookieOptions } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const safeFetch = async (url: RequestInfo | URL, options?: RequestInit) => {
  try {
    return await fetch(url, options);
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
};

function assertAnonKey(key: string | undefined) {
  if (!key) return;
  try {
    const parts = key.split(".");
    if (parts.length === 3) {
      const payloadStr = typeof atob === "function" 
        ? atob(parts[1]) 
        : Buffer.from(parts[1], "base64").toString("utf-8");
      const payload = JSON.parse(payloadStr);
      if (payload.role && payload.role !== "anon") {
        const errorMsg = `CRITICAL CONFIG ERROR: NEXT_PUBLIC_SUPABASE_ANON_KEY has role '${payload.role}'. Must be 'anon'. Rejecting to prevent admin key leakage.`;
        console.error(errorMsg);
        if (process.env.NODE_ENV === "production") {
          throw new Error(errorMsg);
        }
      }
    }
  } catch (e: any) {
    if (process.env.NODE_ENV === "production" && e.message.includes("CRITICAL CONFIG ERROR")) {
      throw e;
    }
  }
}

function checkEnv() {
  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined') {
       throw new Error("Missing required Supabase environment variables");
    }
  }
  assertAnonKey(supabaseAnonKey);
}

/**
 * ✅ Client-side (use in 'use client' components)
 */
export const createClientComponentClient = () => {
  checkEnv();
  return createBrowserClient(supabaseUrl!, supabaseAnonKey!, {
    global: { fetch: safeFetch },
  });
};

/**
 * ✅ Server Components / Actions 
 */
export const createServerComponentClient = (cookieStore: any) => {
  checkEnv();
  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
    global: { fetch: safeFetch },
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value, ...options });
        } catch (error) {
          console.warn("Failed to set cookie in Server Component", error);
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value: "", ...options });
        } catch (error) {
          console.warn("Failed to remove cookie in Server Component", error);
        }
      },
    },
  });
};

/**
 * ✅ Middleware
 */
export function createMiddlewareSupabaseClient(request: any, response: any) {
  checkEnv();
  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
    global: { fetch: safeFetch },
    cookies: {
      get(name: string) {
        return request.cookies.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        request.cookies.set({ name, value, ...options });
        response.cookies.set({ name, value, ...options });
      },
      remove(name: string, options: CookieOptions) {
        request.cookies.set({ name, value: "", ...options });
        response.cookies.set({ name, value: "", ...options });
      },
    },
  });
}

