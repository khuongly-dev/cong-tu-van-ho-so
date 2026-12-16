"use server";

import { refresh } from "next/cache";
import { isRequestStatus } from "@/lib/quote";
import { updateRequestStatus } from "@/lib/request-store";

// Server Action cho nút Duyệt / Từ chối ở /admin/requests (components/admin/request-actions.tsx).
// ⚠️ Chưa có đăng nhập admin (Tuần 6): ai biết địa chỉ cũng gọi được hàm này bằng một POST trực tiếp.
// Khi làm đăng nhập, phải kiểm tra quyền admin ở ĐẦU hàm này, không chỉ ẩn trang.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setRequestStatus(
  id: string,
  status: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof id !== "string" || !UUID.test(id) || !isRequestStatus(status)) {
    return { ok: false, error: "Dữ liệu không hợp lệ." };
  }

  try {
    const found = await updateRequestStatus(id, status);
    if (!found) return { ok: false, error: "Không tìm thấy yêu cầu này." };
  } catch (error) {
    console.error("Supabase error:", error);
    return { ok: false, error: "Chưa cập nhật được, bạn thử lại nhé." };
  }

  // Tải lại dữ liệu trang hiện tại để bảng hiển thị trạng thái mới.
  refresh();
  return { ok: true };
}
