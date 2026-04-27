import { createBrowserClient, createServerClient, type CookieOptions } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing required Supabase environment variables");
}

/**
 * ✅ Client-side (use in 'use client' components)
 * No server-specific imports here to avoid bundling errors.
 */
export const createClientComponentClient = () =>
  createBrowserClient(supabaseUrl!, supabaseAnonKey!);

/**
 * ✅ Server Components / Actions 
 * Caller must provide the cookie store (e.g. from cookies() in next/headers)
 */
export const createServerComponentClient = (cookieStore: any) =>
  createServerClient(supabaseUrl!, supabaseAnonKey!, {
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

/**
 * ✅ Middleware
 * Specifically handles the request/response cookie sync for middleware.ts
 */
export function createMiddlewareSupabaseClient(request: any, response: any) {
  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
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
