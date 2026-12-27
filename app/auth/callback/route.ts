import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { supabaseAuth } from "@/lib/supabase-auth";

// After Google sign-in, Supabase sends the user here with a one-time `code`.
// Exchange the code for a session (stored in cookies), then open the portal.
// If the user cancels on Google's screen there is no code.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) redirect("/login?error=1");

  const { error } = await (await supabaseAuth()).auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Supabase Auth error:", error);
    redirect("/login?error=1");
  }
  redirect("/portal");
}
