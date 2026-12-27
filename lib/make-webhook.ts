import "server-only";

// Báo cho Make.com khi có sự kiện mới, sau khi đã lưu vào Supabase:
// - bao_gia_moi: khách gửi form báo giá (app/actions/quote.ts)
// - da_duyet: admin bấm Duyệt (app/actions/requests.ts)
// Hai sự kiện có thể dùng chung một địa chỉ webhook, kịch bản Make phân biệt bằng trường `event`.
// Địa chỉ webhook nằm ở biến môi trường, chỉ dùng phía server: ai biết địa chỉ đều gửi được dữ liệu giả.

export interface QuoteWebhookPayload {
  full_name: string;
  email: string;
  /** Tên gói để hiển thị, ví dụ "Toàn diện". */
  package: string;
  /** Giá bằng VND, dạng số. */
  quote: number;
}

export interface ApprovalWebhookPayload {
  /** null với các yêu cầu gửi trước khi form có ô họ tên. */
  full_name: string | null;
  email: string;
  login_link: string;
}

/**
 * Link đăng nhập gửi cho khách khi yêu cầu được duyệt.
 * Trỏ tới trang đăng nhập (app/login/page.tsx); trong Make.com, nút trong email dùng trường `login_link`.
 * Duyệt từ máy cá nhân thì cần NEXT_PUBLIC_SITE_URL, nếu không khách sẽ nhận link localhost.
 */
export function getLoginLink(): string {
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const site =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (productionHost ? `https://${productionHost}` : "http://localhost:3000");
  return new URL("/login", site).toString();
}

export function sendQuoteWebhook(payload: QuoteWebhookPayload) {
  return postToMake("MAKE_QUOTE_WEBHOOK_URL", { event: "bao_gia_moi", ...payload });
}

export function sendApprovalWebhook(payload: ApprovalWebhookPayload) {
  return postToMake("MAKE_APPROVAL_WEBHOOK_URL", { event: "da_duyet", ...payload });
}

/** Không bao giờ throw: dữ liệu đã được lưu, webhook lỗi thì chỉ ghi log. */
async function postToMake(
  envName: "MAKE_QUOTE_WEBHOOK_URL" | "MAKE_APPROVAL_WEBHOOK_URL",
  body: { event: string },
): Promise<void> {
  const url = process.env[envName];
  if (!url) {
    console.warn(`Chưa có ${envName}, bỏ qua việc gửi webhook ${body.event}.`);
    return;
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`Webhook ${body.event} lỗi: HTTP ${res.status}`, (await res.text()).slice(0, 200));
    }
  } catch (error) {
    console.error(`Không gửi được webhook ${body.event}:`, error);
  }
}
