"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseAuth } from "@/lib/supabase-auth";

// Nút "Đăng nhập bằng Google" (app/login/page.tsx) và "Đăng xuất" (app/portal/page.tsx).

/** Địa chỉ website người dùng đang mở (localhost hoặc Vercel), để Google đưa họ về đúng chỗ đó. */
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
      // Địa chỉ này phải nằm trong Redirect URLs của Supabase, nếu không Supabase sẽ đưa về Site URL.
      redirectTo: `${await currentOrigin()}/auth/callback`,
      // Luôn cho chọn tài khoản, kể cả khi trình duyệt chỉ có một tài khoản Google.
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
  // "local": chỉ đăng xuất trên trình duyệt này, không ảnh hưởng máy khác.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) console.error("Supabase Auth error:", error);
  redirect("/login");
}
