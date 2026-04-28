import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

const VALID_ROLES = ['candidate', 'recruiter'];

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

  if (code) {
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            cookieStore.set({ name, value, ...options });
          },
          remove(name: string, options: CookieOptions) {
            cookieStore.set({ name, value: '', ...options });
          },
        },
      }
    );

    const { data: authData, error } = await supabase.auth.exchangeCodeForSession(code);
    
    if (!error && authData?.user) {
      const user = authData.user;
      
      // Use service role with supabase-js (not SSR) to bypass RLS safely
      const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { autoRefreshToken: false, persistSession: false } }
      );

      // Check if user already exists in our users table
      const { data: existingUser } = await supabaseAdmin
        .from('users')
        .select('id, role')
        .eq('id', user.id)
        .single();
      
      let userRole: string;

      if (existingUser) {
        // EXISTING USER: Always use their stored role (prevents role injection)
        userRole = existingUser.role;
      } else {
        // NEW USER: Prefer role from user_metadata, fallback to URL param from signup form
        const metadataRole = user.user_metadata?.role;
        const urlRole = requestUrl.searchParams.get('role');
        
        const rawRole = metadataRole || urlRole;
        userRole = VALID_ROLES.includes(rawRole) ? rawRole : 'candidate';

        // Insert new user record
        const { error: insertError } = await supabaseAdmin.from('users').insert({
          id: user.id,
          email: user.email,
          role: userRole,
          full_name: user.user_metadata?.full_name || '',
        });

        if (insertError) {
          console.error('Failed to create user record:', insertError);
        }
      }

      // Redirect based on role
      return NextResponse.redirect(
        new URL(userRole === 'recruiter' ? '/recruiter/dashboard' : '/dashboard', request.url)
      );
    }
  }

  // Fallback redirect
  return NextResponse.redirect(new URL('/dashboard', request.url));
}
