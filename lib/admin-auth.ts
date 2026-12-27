import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getCurrentUser } from "@/lib/supabase-auth";

// Quyền vào /admin: phải đăng nhập VÀ có trong bảng `admin_users` (thêm bằng tay trong Supabase).
// Học viên đăng nhập Google cũng có phiên hợp lệ, nên chỉ kiểm tra "đã đăng nhập" là chưa đủ.
// Hỏi database mỗi request, nên xoá một người khỏi bảng là họ mất quyền ngay.

export async function isAdminUser(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin()
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

/** Người đang mở trang có phải quản trị viên không. Dùng ở đầu mỗi Server Action của /admin. */
export const isAdmin = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser();
  return user !== null && (await isAdminUser(user.id));
});

/**
 * Gọi ở đầu MỌI trang trong app/admin/(dashboard), trước khi đọc dữ liệu.
 * Không đặt ở layout: Next.js không chạy lại layout khi chuyển trang và vẫn render trang bên trong.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
