import "server-only";
import { connection } from "next/server";
import { isRequestStatus, type RequestStatus, type ServicePackage } from "@/lib/quote";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Đọc và đổi trạng thái yêu cầu báo giá (bảng `requests`) cho trang /admin/requests.
// Bảng bật RLS không có policy, chỉ secret key trên server truy cập được (xem lib/supabase-admin.ts).
// Yêu cầu mới được tạo ở app/actions/quote.ts.

export interface QuoteRequest {
  id: string;
  /** null với các yêu cầu gửi trước khi form có ô họ tên. */
  fullName: string | null;
  country: string;
  degreeLevel: string;
  package: ServicePackage;
  quote: number;
  email: string;
  phone: string;
  status: RequestStatus;
  createdAt: string;
}

export async function listRequests(limit = 200): Promise<QuoteRequest[]> {
  // Dữ liệu theo từng request: không prerender lúc build, luôn đọc bản mới nhất.
  await connection();
  const { data, error } = await supabaseAdmin()
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    country: row.country,
    degreeLevel: row.degree_level,
    package: row.package as ServicePackage,
    quote: row.quote,
    email: row.email,
    phone: row.phone,
    status: isRequestStatus(row.status) ? row.status : "cho_duyet",
    createdAt: row.created_at,
  }));
}

export type StatusUpdate =
  | { result: "changed"; fullName: string | null; email: string }
  | { result: "unchanged" }
  | { result: "not_found" };

/**
 * Đổi trạng thái một yêu cầu. Chỉ trả về "changed" khi trạng thái thật sự đổi, nên bấm Duyệt hai lần
 * liên tiếp (hoặc từ hai tab) không báo cho khách hai lần.
 */
export async function updateRequestStatus(id: string, status: RequestStatus): Promise<StatusUpdate> {
  const { data, error } = await supabaseAdmin()
    .from("requests")
    .update({ status })
    .eq("id", id)
    .neq("status", status)
    .select("full_name, email")
    .maybeSingle();
  if (error) throw error;
  if (data) return { result: "changed", fullName: data.full_name, email: data.email };

  const existing = await supabaseAdmin().from("requests").select("id").eq("id", id).maybeSingle();
  if (existing.error) throw existing.error;
  return { result: existing.data ? "unchanged" : "not_found" };
}
