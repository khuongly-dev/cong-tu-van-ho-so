import "server-only";
import { createAdminClient } from "@supabase/server/core";
import type { Database } from "@/lib/database.types";

// Client Supabase dùng secret key (SUPABASE_SECRET_KEY), bỏ qua RLS. Chỉ chạy trên server:
// `import "server-only"` làm build báo lỗi nếu lỡ import file này vào Client Component.
// Các bảng conversations, messages, requests bật RLS không có policy, nên đây là cách DUY NHẤT để đọc/ghi chúng.
// Hồ sơ học viên (student_*) chỉ ghi qua đây, còn đọc thì qua lib/supabase-auth.ts để RLS có tác dụng.

let client: ReturnType<typeof createAdminClient<Database>> | undefined;

export function supabaseAdmin() {
  // Tạo lúc cần dùng (không tạo khi build) và dùng lại cho các request sau.
  client ??= createAdminClient<Database>();
  return client;
}
