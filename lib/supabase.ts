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

function checkEnv() {
  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined') {
       throw new Error("Missing required Supabase environment variables");
    }
  }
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

