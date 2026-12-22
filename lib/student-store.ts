import "server-only";
import { cookies } from "next/headers";
import { docTypes, parseDocData, type DocDataMap, type DocType, type DocumentSet } from "@/lib/documents";
import { supabaseAdmin as db } from "@/lib/supabase-admin";

// Hồ sơ học viên (bảng `student_profiles`) và giấy tờ đã nộp (bảng `student_documents`).
// Dữ liệu cá nhân: hai bảng bật RLS, không có policy, thu hồi mọi quyền của anon/authenticated,
// nên chỉ server dùng secret key đọc/ghi được (xem lib/supabase-admin.ts).
//
// Chưa có đăng nhập (Tuần 6): trình duyệt giữ mã hồ sơ trong cookie httpOnly
// (JavaScript trên trang không đọc được), giống cách chatbot giữ mã cuộc trò chuyện.
// Khi làm đăng nhập, thay cookie này bằng id của user đã đăng nhập.

const COOKIE = "duhocvui_profile";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 90; // 90 ngày
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Mã hồ sơ trong cookie, hoặc undefined nếu chưa có / không hợp lệ. */
export async function readProfileId(): Promise<string | undefined> {
  const value = (await cookies()).get(COOKIE)?.value;
  return value && UUID.test(value) ? value : undefined;
}

/** Lấy hồ sơ gắn với cookie; chưa có (hoặc đã bị xoá khỏi DB) thì tạo mới và đặt cookie. Chỉ gọi trong Server Action. */
export async function getOrCreateProfileId(): Promise<string> {
  const existing = await readProfileId();
  if (existing) {
    const { data, error } = await db().from("student_profiles").select("id").eq("id", existing).maybeSingle();
    if (error) throw error;
    if (data) return data.id;
  }

  const { data, error } = await db().from("student_profiles").insert({}).select("id").single();
  if (error) throw error;
  (await cookies()).set(COOKIE, data.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/portal",
    maxAge: COOKIE_MAX_AGE,
  });
  return data.id;
}

export async function getDocuments(profileId: string): Promise<DocumentSet> {
  const { data, error } = await db()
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
  const { error } = await db()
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
