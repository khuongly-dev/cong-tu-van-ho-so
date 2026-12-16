import "server-only";
import { connection } from "next/server";
import { isRequestStatus, type RequestStatus, type ServicePackage } from "@/lib/quote";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Đọc và đổi trạng thái yêu cầu báo giá (bảng `requests`) cho trang /admin/requests.
// Bảng bật RLS không có policy, chỉ secret key trên server truy cập được (xem lib/supabase-admin.ts).
// Yêu cầu mới được tạo ở app/actions/quote.ts.

export interface QuoteRequest {
  id: string;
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

/** Trả về false nếu không có yêu cầu với mã này. */
export async function updateRequestStatus(id: string, status: RequestStatus): Promise<boolean> {
  const { data, error } = await supabaseAdmin()
    .from("requests")
    .update({ status })
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return data.length > 0;
}
