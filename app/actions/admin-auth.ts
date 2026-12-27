"use server";

import { redirect } from "next/navigation";
import { isAdminUser } from "@/lib/admin-auth";
import { supabaseAuth } from "@/lib/supabase-auth";

// Sign-in / sign-out for the admin area with email and password (app/admin/login/page.tsx).
// There is no sign-up: accounts are created in Supabase and added to the `admin_users` table.

export interface AdminSignInState {
  error: string | null;
}

export async function signInAdmin(_prev: AdminSignInState, formData: FormData): Promise<AdminSignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Please enter your email and password." };

  const supabase = await supabaseAuth();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials" || error.code === "email_not_confirmed") {
      return { error: "Incorrect email or password." };
    }
    console.error("Supabase Auth error:", error);
    return { error: "Could not sign you in. Please try again in a few minutes." };
  }

  let allowed = false;
  try {
    allowed = await isAdminUser(data.user.id);
  } catch (dbError) {
    console.error("Supabase error:", dbError);
  }
  if (!allowed) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "This account does not have access to the admin area." };
  }
  redirect("/admin/requests");
}

export async function signOutAdmin() {
  const { error } = await (await supabaseAuth()).auth.signOut({ scope: "local" });
  if (error) console.error("Supabase Auth error:", error);
  redirect("/admin/login");
}
