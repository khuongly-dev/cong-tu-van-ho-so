"use server";

import { countries, degreeLevels, servicePackages } from "@/lib/quote";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Server Action của form báo giá trên trang chủ (components/landing/quote-form.tsx).
// Chạy trên server: tự tính giá theo bảng giá trong lib/quote.ts (không tin giá từ trình duyệt),
// kiểm tra dữ liệu, rồi lưu vào bảng `requests` bằng secret key. Trình duyệt không truy cập DB.
// Lưu ý: ai cũng gọi được hàm này bằng một POST trực tiếp, nên mọi dữ liệu đều phải kiểm tra lại ở đây.

export interface QuoteInput {
  country: string;
  degreeLevel: string;
  package: string;
  email: string;
  phone: string;
}

export type QuoteResult =
  | { ok: true; quote: number; packageName: string }
  | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Số Việt Nam: 0xxxxxxxxx hoặc +84xxxxxxxxx (cho phép khoảng trắng, dấu chấm, gạch ngang).
const PHONE = /^(\+84|0)\d{9,10}$/;

export async function submitQuote(input: QuoteInput): Promise<QuoteResult> {
  const country = String(input?.country ?? "");
  const degreeLevel = String(input?.degreeLevel ?? "");
  const email = String(input?.email ?? "").trim().toLowerCase();
  const phone = String(input?.phone ?? "").replace(/[\s.-]/g, "");
  const pkg = servicePackages.find((p) => p.id === input?.package);

  if (!(countries as readonly string[]).includes(country)) {
    return { ok: false, error: "Bạn vui lòng chọn quốc gia muốn du học." };
  }
  if (!degreeLevels.some((l) => l.value === degreeLevel)) {
    return { ok: false, error: "Bậc học không hợp lệ." };
  }
  if (!pkg) {
    return { ok: false, error: "Gói dịch vụ không hợp lệ." };
  }
  if (email.length > 254 || !EMAIL.test(email)) {
    return { ok: false, error: "Email chưa đúng định dạng." };
  }
  if (!PHONE.test(phone)) {
    return { ok: false, error: "Số điện thoại chưa đúng (ví dụ 0901234567)." };
  }

  const { error } = await supabaseAdmin().from("requests").insert({
    country,
    degree_level: degreeLevel,
    package: pkg.id,
    quote: pkg.price,
    email,
    phone,
  });
  if (error) {
    console.error("Supabase error:", error);
    return { ok: false, error: "Chưa gửi được yêu cầu, bạn thử lại sau ít phút nhé." };
  }

  return { ok: true, quote: pkg.price, packageName: pkg.name };
}
