import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";

// Sign-in with Supabase Auth (Google). The session lives in cookies managed by @supabase/ssr.
// This client uses the publishable key + the user's session, so RLS applies: it can only read that user's own profile.
// supabaseAdmin() bypasses RLS, so when writing for /portal always take the id from getCurrentUser(),
// never from the browser.

export interface CurrentUser {
  id: string;
  email: string | null;
  name: string | null;
}

/** Created fresh for each request, never shared between requests. */
export async function supabaseAuth() {
  const cookieStore = await cookies();
  return createServerClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot write cookies; proxy.ts has already refreshed the session by then.
        }
      },
    },
  });
}

/** The signed-in user, or null. getClaims() verifies the token's signature instead of only reading the cookie. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const { data, error } = await (await supabaseAuth()).auth.getClaims();
  if (error || !data) return null;
  const { sub, email, user_metadata } = data.claims;
  const name = user_metadata?.full_name;
  return { id: sub, email: email ?? null, name: typeof name === "string" && name ? name : null };
}
