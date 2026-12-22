import "server-only";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Đọc học bổng (bảng `scholarships`). Dữ liệu công khai: RLS có policy cho anon/authenticated chỉ đọc,
// chỉ server (secret key) được thêm/sửa/xoá. Dùng làm công cụ tra cứu cho Gemini (lib/scholarship-suggest.ts).

export interface Scholarship {
  id: string;
  name: string;
  schoolId: string;
  schoolName: string;
  /** Điều kiện tối thiểu; null là không yêu cầu tiêu chí đó. */
  minGpa: number | null;
  minIelts: number | null;
  support: string;
}

export async function listScholarshipsBySchool(schoolId: string): Promise<Scholarship[]> {
  const { data, error } = await supabaseAdmin()
    .from("scholarships")
    .select("id, name, school_id, min_gpa, min_ielts, support, schools(name)")
    .eq("school_id", schoolId)
    .order("name");
  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    schoolId: row.school_id,
    schoolName: row.schools.name,
    minGpa: row.min_gpa === null ? null : Number(row.min_gpa),
    minIelts: row.min_ielts === null ? null : Number(row.min_ielts),
    support: row.support,
  }));
}
