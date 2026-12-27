import "server-only";
import { docTypes, parseDocData, type DocDataMap, type DocType, type DocumentSet } from "@/lib/documents";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseAuth } from "@/lib/supabase-auth";

// Hồ sơ học viên (bảng `student_profiles`) và giấy tờ đã nộp (bảng `student_documents`).
// Dữ liệu cá nhân, bảo vệ bằng RLS ngay trong database:
// - ĐỌC bằng quyền của người đang đăng nhập (supabaseAuth): policy chỉ trả về dòng có id trùng tài khoản đó,
//   nên dù code truyền nhầm mã hồ sơ của người khác thì cũng không lấy được gì.
// - GHI bằng secret key trên server (supabaseAdmin): học viên không có quyền ghi, để không tự sửa điểm được.
//
// Mã hồ sơ chính là id của tài khoản đăng nhập (getCurrentUser trong lib/supabase-auth.ts): mỗi người một hồ sơ,
// đổi máy vẫn mở lại được. Luôn lấy id từ phiên đăng nhập, không bao giờ nhận từ trình duyệt.

/** Tạo hồ sơ cho tài khoản nếu chưa có. Gọi trước khi lưu giấy tờ. */
export async function ensureProfile(userId: string): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("student_profiles")
    .upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function getDocuments(profileId: string): Promise<DocumentSet> {
  const { data, error } = await (await supabaseAuth())
    .from("student_documents")
    .select("doc_type, file_name, extracted, uploaded_at")
    .eq("profile_id", profileId);
  if (error) throw error;

  const docs: DocumentSet = {};
  for (const row of data) {
    const type = row.doc_type as DocType;
    if (!docTypes.includes(type)) continue;
    // Làm sạch lại khi đọc ra, phòng dữ liệu cũ hoặc sửa tay trong DB.
    (docs as Record<DocType, unknown>)[type] = {
      fileName: row.file_name,
      uploadedAt: row.uploaded_at,
      data: parseDocData(type, row.extracted),
    };
  }
  return docs;
}

/** Lưu (hoặc ghi đè khi nộp lại) một loại giấy tờ của hồ sơ. */
export async function saveDocument<T extends DocType>(
  profileId: string,
  type: T,
  fileName: string,
  data: DocDataMap[T],
): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("student_documents")
    .upsert(
      {
        profile_id: profileId,
        doc_type: type,
        file_name: fileName,
        extracted: { ...data },
        uploaded_at: new Date().toISOString(),
      },
      { onConflict: "profile_id,doc_type" },
    );
  if (error) throw error;
}
