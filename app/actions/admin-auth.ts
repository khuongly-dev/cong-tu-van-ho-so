"use server";

import { redirect } from "next/navigation";
import { isAdminUser } from "@/lib/admin-auth";
import { supabaseAuth } from "@/lib/supabase-auth";

// Đăng nhập / đăng xuất trang quản trị bằng email và mật khẩu (app/admin/login/page.tsx).
// Không có đăng ký: tài khoản được tạo sẵn trong Supabase và thêm vào bảng `admin_users`.

export interface AdminSignInState {
  error: string | null;
}

export async function signInAdmin(_prev: AdminSignInState, formData: FormData): Promise<AdminSignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Bạn vui lòng nhập email và mật khẩu." };

  const supabase = await supabaseAuth();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials" || error.code === "email_not_confirmed") {
      return { error: "Email hoặc mật khẩu không đúng." };
    }
    console.error("Supabase Auth error:", error);
    return { error: "Chưa đăng nhập được, bạn thử lại sau ít phút nhé." };
  }

  let allowed = false;
  try {
    allowed = await isAdminUser(data.user.id);
  } catch (dbError) {
    console.error("Supabase error:", dbError);
  }
  if (!allowed) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "Tài khoản này không có quyền vào trang quản trị." };
  }
  redirect("/admin/requests");
}

export async function signOutAdmin() {
  const { error } = await (await supabaseAuth()).auth.signOut({ scope: "local" });
  if (error) console.error("Supabase Auth error:", error);
  redirect("/admin/login");
}
