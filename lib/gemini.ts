import "server-only";
import { GoogleGenAI, type GenerateContentParameters, type GenerateContentResponse } from "@google/genai";

// Gọi Gemini cho các tác vụ nặng (đọc giấy tờ, gợi ý học bổng). Chạy trên server: GEMINI_API_KEY
// không bao giờ xuống trình duyệt. Chatbot trang chủ dùng bản lite riêng (app/api/chat/route.ts).

// Bản Flash, không dùng bản lite: khi thử với ảnh CMND bị mờ, bản lite tự bịa ra tên và số giấy tờ,
// còn bản Flash trả về null đúng như yêu cầu. Model thứ hai chỉ dùng khi model đầu đang quá tải.
const MODELS = ["gemini-3.5-flash", "gemini-3.8-flash"];

// Mỗi lần gọi tối đa 45 giây: khi Gemini quá tải, request có thể treo rất lâu và học viên chờ mãi.
// Tối đa 2 lần gọi (model chính rồi model dự phòng) + 2 giây nghỉ, nằm gọn trong maxDuration 120 giây của /portal.
const TIMEOUT_MS = 45_000;

let client: GoogleGenAI | undefined;

/** Lỗi có đáng thử lại không: quá tải (503), hết lượt (429), lỗi server khác (5xx) hoặc quá thời gian (không có status). */
function isRetryable(error: unknown): boolean {
  const status = (error as { status?: number }).status;
  return status === undefined || status === 429 || status >= 500;
}

/** Gọi model chính; quá tải, lỗi server hoặc quá 45 giây thì nghỉ 2 giây rồi chuyển sang model dự phòng. */
export async function generateWithRetry(
  request: Omit<GenerateContentParameters, "model">,
): Promise<GenerateContentResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Server chưa cấu hình GEMINI_API_KEY.");
  // Tắt cơ chế tự thử lại ngầm của SDK để tổng thời gian chờ nằm trong tầm kiểm soát của hàm này.
  client ??= new GoogleGenAI({ apiKey, httpOptions: { timeout: TIMEOUT_MS, retryOptions: { attempts: 1 } } });

  let lastError: unknown;
  for (const [i, model] of MODELS.entries()) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, 2000));
    try {
      return await client.models.generateContent({ model, ...request });
    } catch (error) {
      lastError = error;
      console.warn(`Gemini ${model} lỗi, ${i + 1 < MODELS.length ? "chuyển model dự phòng" : "dừng"}:`, (error as Error).message?.slice(0, 200));
      if (!isRetryable(error)) throw error;
    }
  }
  throw lastError;
}
