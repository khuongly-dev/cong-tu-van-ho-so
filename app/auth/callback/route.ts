import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { supabaseAuth } from "@/lib/supabase-auth";

// Google đăng nhập xong, Supabase đưa người dùng về đây kèm `code` dùng một lần.
// Đổi code lấy phiên đăng nhập (lưu vào cookie) rồi vào cổng hồ sơ.
// Người dùng bấm huỷ ở màn hình Google thì không có code.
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
