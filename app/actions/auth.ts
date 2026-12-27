"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseAuth } from "@/lib/supabase-auth";

// The "Sign in with Google" button (app/login/page.tsx) and "Sign out" (app/portal/page.tsx).

/** The address the user is on (localhost or Vercel), so Google sends them back to the same place. */
async function currentOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

export async function signInWithGoogle() {
  const supabase = await supabaseAuth();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      // This address must be in Supabase's Redirect URLs, otherwise Supabase falls back to the Site URL.
      redirectTo: `${await currentOrigin()}/auth/callback`,
      // Always show the account chooser, even if the browser has only one Google account.
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("Supabase Auth error:", error);
    redirect("/login?error=1");
  }
  redirect(data.url);
}

export async function signOut() {
  const supabase = await supabaseAuth();
  // "local": only signs out this browser, other devices are not affected.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) console.error("Supabase Auth error:", error);
  redirect("/login");
}
