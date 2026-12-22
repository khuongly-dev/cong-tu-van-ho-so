import "server-only";
import { connection } from "next/server";
import type { School } from "@/lib/mock-data";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Đọc trường tham chiếu (bảng `schools`) cho trang /admin/schools.
// Bảng này là dữ liệu công khai: RLS có policy cho phép anon/authenticated chỉ đọc (select),
// không ai ngoài server (secret key) được thêm/sửa/xoá.

export async function listSchools(): Promise<School[]> {
  // Dữ liệu theo từng request: không prerender lúc build, luôn đọc bản mới nhất.
  await connection();
  const { data, error } = await supabaseAdmin()
    .from("schools")
    .select("id, name, country, min_gpa, min_ielts")
    .order("country")
    .order("name");
  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    country: row.country,
    minGpa: Number(row.min_gpa),
    minIelts: Number(row.min_ielts),
  }));
}
