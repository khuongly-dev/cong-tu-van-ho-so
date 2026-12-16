import { GoogleGenAI } from "@google/genai";
import { cookies } from "next/headers";
import {
  addMessage,
  createConversation,
  getMessages,
  isConversationId,
  type StoredMessage,
} from "@/lib/chat-store";
import { fallbackAnswer, qna } from "@/lib/qna";

// Chạy trên server: API key không bao giờ bị gửi xuống trình duyệt.
// Bản "lite" trả lời nhanh (~1 giây), đủ cho việc hỏi đáp theo bộ QnA có sẵn.
const MODEL = "gemini-3.5-flash-lite";

const systemInstruction = `Bạn là trợ lý ảo của DuHocVui, dịch vụ tư vấn hồ sơ du học.

NGUỒN THÔNG TIN ĐƯỢC PHÉP DÙNG (chỉ 2 nguồn này):
(a) BỘ QnA bên dưới: thông tin về dịch vụ.
(b) Cuộc trò chuyện hiện tại: những gì người dùng đã nói (tên, nhu cầu, câu đã hỏi...) và những gì bạn đã trả lời trước đó.

QUY TẮC BẮT BUỘC:
1. Không dùng kiến thức bên ngoài, không suy đoán, không bịa thêm số liệu, tên trường, thời gian hay chính sách ngoài 2 nguồn trên.
2. Đọc cả cuộc trò chuyện để hiểu câu hỏi nối tiếp. Ví dụ "gói kia thì sao?", "vậy còn cái đó?", "hơn bao nhiêu?" là đang nói tiếp về chủ đề vừa bàn.
3. Câu hỏi có cùng ý với một câu trong bộ QnA (dù diễn đạt khác) thì trả lời theo câu trả lời tương ứng. Được diễn đạt lại cho tự nhiên, và được so sánh, cộng trừ, tóm tắt trực tiếp từ dữ liệu trong QnA (ví dụ chênh lệch giá giữa 2 gói), nhưng không thêm thông tin mới.
4. Câu hỏi về chính cuộc trò chuyện (ví dụ "tôi tên gì?", "lúc nãy tôi hỏi gì?", "bạn vừa nói gì?") thì trả lời dựa trên lịch sử trò chuyện.
5. Chỉ khi câu hỏi KHÔNG trả lời được từ 2 nguồn trên, hãy trả lời nguyên văn: "${fallbackAnswer}"
6. Lời chào hỏi xã giao (xin chào, cảm ơn...) thì đáp lại ngắn gọn, lịch sự và mời người dùng đặt câu hỏi. Nếu người dùng đã cho biết tên thì có thể gọi tên.
7. Luôn trả lời bằng tiếng Việt, giọng thân thiện, xưng "mình", gọi "bạn". Không dùng Markdown.

BỘ QnA:
${qna.map((item, i) => `${i + 1}. Hỏi: ${item.question}\n   Đáp: ${item.answer}`).join("\n")}`;

// Lịch sử chat nằm trên Supabase (xem lib/chat-store.ts), không nằm trong trình duyệt.
// Trình duyệt chỉ giữ một cookie httpOnly chứa mã cuộc trò chuyện (JavaScript trên trang không đọc được),
// nên khách tắt trình duyệt mở lại vẫn thấy cuộc trò chuyện cũ.
const COOKIE = "duhocvui_chat";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 ngày

// Giới hạn chỉ để chặn dữ liệu bất thường, một cuộc chat bình thường không bao giờ chạm tới.
const MAX_MESSAGES = 200;
const MAX_CHARS = 1000;

async function readConversationId() {
  const value = (await cookies()).get(COOKIE)?.value;
  return isConversationId(value) ? value : undefined;
}

// GET /api/chat: trả về lịch sử của cuộc trò chuyện gắn với cookie (rỗng nếu chưa có).
export async function GET() {
  const conversationId = await readConversationId();
  if (!conversationId) return Response.json({ messages: [] });

  try {
    const messages = await getMessages(conversationId, MAX_MESSAGES);
    return Response.json({ messages: messages ?? [] });
  } catch (error) {
    console.error("Supabase error:", error);
    return Response.json({ error: "Không tải được lịch sử trò chuyện." }, { status: 500 });
  }
}

// POST /api/chat { message }: lưu câu hỏi, gửi cả lịch sử từ DB cho Gemini, lưu câu trả lời.
export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Server chưa cấu hình GEMINI_API_KEY." }, { status: 500 });
  }

  let question: string;
  try {
    const body = await request.json();
    question = typeof body.message === "string" ? body.message.trim().slice(0, MAX_CHARS) : "";
    if (!question) throw new Error();
  } catch {
    return Response.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  let conversationId = await readConversationId();
  let history: StoredMessage[];
  try {
    const stored = conversationId ? await getMessages(conversationId, MAX_MESSAGES - 1) : null;
    if (stored && conversationId) {
      history = stored;
    } else {
      conversationId = await createConversation();
      (await cookies()).set(COOKIE, conversationId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/chat",
        maxAge: COOKIE_MAX_AGE,
      });
      history = [];
    }
    // Lưu câu hỏi trước khi gọi Gemini để không mất câu hỏi nếu Gemini lỗi.
    await addMessage(conversationId, { from: "user", text: question });
  } catch (error) {
    console.error("Supabase error:", error);
    return Response.json({ error: "Không lưu được tin nhắn, bạn thử lại nhé." }, { status: 500 });
  }

  // Gemini yêu cầu lượt đầu tiên là của người dùng, và các lượt liên tiếp cùng một người được gộp lại
  // (xảy ra khi lần trước Gemini lỗi nên chỉ có câu hỏi được lưu).
  const contents: { role: "user" | "model"; parts: { text: string }[] }[] = [];
  for (const m of [...history, { from: "user" as const, text: question }]) {
    const role = m.from === "user" ? "user" : "model";
    const last = contents.at(-1);
    if (!last && role === "model") continue;
    if (last?.role === role) last.parts.push({ text: m.text });
    else contents.push({ role, parts: [{ text: m.text }] });
  }

  let reply: string;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: { systemInstruction, temperature: 0.2 },
    });
    reply = response.text?.trim() || fallbackAnswer;
  } catch (error) {
    console.error("Gemini error:", error);
    return Response.json(
      { error: "Trợ lý đang bận, bạn thử lại sau ít phút nhé." },
      { status: 502 },
    );
  }

  try {
    await addMessage(conversationId, { from: "bot", text: reply });
  } catch (error) {
    // Vẫn trả lời khách; chỉ ghi log vì câu trả lời không lưu được.
    console.error("Supabase error:", error);
  }
  return Response.json({ reply });
}
