import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";

// Đăng nhập bằng Supabase Auth (Google). Phiên đăng nhập nằm trong cookie do @supabase/ssr quản lý.
// Client ở đây dùng publishable key + phiên của người dùng nên bị RLS giới hạn: chỉ đọc được hồ sơ của chính họ.
// supabaseAdmin() thì bỏ qua RLS, nên khi dùng nó để ghi cho /portal phải lấy id từ getCurrentUser(),
// không nhận id từ trình duyệt.

export interface CurrentUser {
  id: string;
  email: string | null;
  name: string | null;
}

/** Tạo mới cho từng request, không dùng chung giữa các request. */
export async function supabaseAuth() {
  const cookieStore = await cookies();
  return createServerClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Component không ghi được cookie; proxy.ts đã làm mới phiên trước đó rồi.
        }
      },
    },
  });
}

/** Người đang đăng nhập, hoặc null. getClaims() kiểm tra chữ ký của token, không chỉ đọc cookie. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const { data, error } = await (await supabaseAuth()).auth.getClaims();
  if (error || !data) return null;
  const { sub, email, user_metadata } = data.claims;
  const name = user_metadata?.full_name;
  return { id: sub, email: email ?? null, name: typeof name === "string" && name ? name : null };
}
