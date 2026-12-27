import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getCurrentUser } from "@/lib/supabase-auth";

// Access to /admin: the user must be signed in AND listed in the `admin_users` table (added by hand in Supabase).
// Students signed in with Google also have a valid session, so checking "is signed in" is not enough.
// The database is asked on every request, so removing someone from the table revokes access immediately.

export async function isAdminUser(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin()
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

/** Whether the current visitor is an admin. Use at the start of every /admin Server Action. */
export const isAdmin = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser();
  return user !== null && (await isAdminUser(user.id));
});

/**
 * Call at the start of EVERY page in app/admin/(dashboard), before reading data.
 * Not in the layout: Next.js does not re-run layouts on navigation and still renders the page inside.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
