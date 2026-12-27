"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getLoginLink, sendApprovalWebhook } from "@/lib/make-webhook";
import { isRequestStatus } from "@/lib/quote";
import { updateRequestStatus } from "@/lib/request-store";

// Server Action cho nút Duyệt / Từ chối ở /admin/requests (components/admin/request-actions.tsx).
// Ai cũng gọi được hàm này bằng một POST trực tiếp, nên phải kiểm tra quyền admin ở ĐẦU hàm, không chỉ ẩn trang.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setRequestStatus(
  id: string,
  status: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof id !== "string" || !UUID.test(id) || !isRequestStatus(status)) {
    return { ok: false, error: "Dữ liệu không hợp lệ." };
  }

  try {
    if (!(await isAdmin())) {
      return { ok: false, error: "Phiên đăng nhập đã hết hạn, bạn tải lại trang để đăng nhập lại nhé." };
    }
    const update = await updateRequestStatus(id, status);
    if (update.result === "not_found") return { ok: false, error: "Không tìm thấy yêu cầu này." };

    if (update.result === "changed" && status === "da_duyet") {
      const { fullName, email } = update;
      // Chạy sau khi đã trả kết quả, admin không phải chờ Make.com.
      after(() =>
        sendApprovalWebhook({ full_name: fullName, email, login_link: getLoginLink() }),
      );
    }
  } catch (error) {
    console.error("Supabase error:", error);
    return { ok: false, error: "Chưa cập nhật được, bạn thử lại nhé." };
  }

  // Tải lại dữ liệu trang hiện tại để bảng hiển thị trạng thái mới.
  refresh();
  return { ok: true };
}
