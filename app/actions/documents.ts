"use server";

import { refresh } from "next/cache";
import { extractDocument } from "@/lib/document-extract";
import { docTypeMeta, isDocType, MAX_FILE_BYTES } from "@/lib/documents";
import { ensureProfile, saveDocument } from "@/lib/student-store";
import { getCurrentUser } from "@/lib/supabase-auth";

// Server Action cho ô tải giấy tờ ở /portal (components/portal/document-upload.tsx).
// Nhận 1 file, kiểm tra loại và dung lượng, gửi cho Gemini đọc, rồi lưu thông tin trích được
// vào hồ sơ. Trình duyệt không bao giờ gọi Supabase hay Gemini trực tiếp.
// Hợp lệ hay cần nộp lại được tính khi hiển thị (checkProfile trong lib/documents.ts),
// nên ở đây chỉ báo lỗi khi KHÔNG xử lý được file (sai định dạng, quá lớn, Gemini lỗi...).
// Ai cũng gọi được hàm này bằng một POST trực tiếp, nên đăng nhập và mọi dữ liệu đều được kiểm tra lại ở đây.

export type UploadResult = { ok: true } | { ok: false; error: string };

/** Nhận diện loại file bằng vài byte đầu, không tin phần đuôi tên file hay `file.type` trình duyệt gửi. */
function sniffMimeType(bytes: Uint8Array): string | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts(0x25, 0x50, 0x44, 0x46)) return "application/pdf"; // %PDF
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

export async function uploadDocument(formData: FormData): Promise<UploadResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Phiên đăng nhập đã hết hạn, bạn tải lại trang để đăng nhập lại nhé." };

  const type = formData.get("docType");
  const file = formData.get("file");
  if (!isDocType(type) || !(file instanceof File)) {
    return { ok: false, error: "Dữ liệu gửi lên không hợp lệ." };
  }
  const meta = docTypeMeta[type];

  if (file.size === 0) return { ok: false, error: "File rỗng, bạn chọn lại file khác nhé." };
  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, error: "File lớn hơn 4 MB. Bạn nén lại hoặc chụp/quét với độ phân giải thấp hơn nhé." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = sniffMimeType(bytes);
  if (meta.kind === "pdf" && mimeType !== "application/pdf") {
    return { ok: false, error: "Bảng điểm cần là file PDF." };
  }
  if (meta.kind === "image" && !mimeType?.startsWith("image/")) {
    return { ok: false, error: `${meta.title} cần là ảnh JPG, PNG hoặc WEBP.` };
  }

  // Bỏ ký tự điều khiển và đường dẫn trong tên file, chỉ dùng để hiển thị lại.
  const fileName =
    (file.name.split(/[\\/]/).pop() ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 255) ||
    (meta.kind === "pdf" ? "bang-diem.pdf" : "anh.jpg");

  let data;
  try {
    data = await extractDocument(type, { bytes, mimeType: mimeType! });
  } catch (error) {
    console.error("Gemini error:", error);
    return {
      ok: false,
      error: "Hệ thống đọc giấy tờ đang quá tải nên chưa xử lý được file này. Bạn thử lại sau ít phút nhé.",
    };
  }

  try {
    await ensureProfile(user.id);
    await saveDocument(user.id, type, fileName, data);
  } catch (error) {
    console.error("Supabase error:", error);
    return { ok: false, error: "Chưa lưu được giấy tờ, bạn thử lại nhé." };
  }

  // Tải lại trang /portal để hiện trạng thái và thông tin mới.
  refresh();
  return { ok: true };
}
