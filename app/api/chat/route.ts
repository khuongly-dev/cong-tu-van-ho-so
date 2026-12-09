import { GoogleGenAI } from "@google/genai";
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

interface ChatMessage {
  from: "user" | "bot";
  text: string;
}

// Gửi cả cuộc trò chuyện từ đầu cho Gemini. Giới hạn chỉ để chặn dữ liệu bất thường,
// một cuộc chat bình thường không bao giờ chạm tới.
const MAX_MESSAGES = 200;
const MAX_CHARS = 1000;

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Server chưa cấu hình GEMINI_API_KEY." }, { status: 500 });
  }

  let messages: ChatMessage[];
  try {
    const body = await request.json();
    messages = body.messages;
    if (!Array.isArray(messages) || messages.length === 0) throw new Error();
  } catch {
    return Response.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  // Giữ mạch hội thoại: lịch sử chat nằm trong state của khung chat (mất khi tải lại trang)
  // và được gửi kèm mỗi lần hỏi. Gemini yêu cầu lượt đầu tiên phải là của người dùng, nên bỏ lời chào mở đầu của bot.
  const recent = messages.slice(-MAX_MESSAGES);
  const firstUser = recent.findIndex((m) => m.from === "user");
  const contents = recent.slice(firstUser).map((m) => ({
    role: m.from === "user" ? "user" : "model",
    parts: [{ text: String(m.text).slice(0, MAX_CHARS) }],
  }));

  if (firstUser === -1 || contents.at(-1)?.role !== "user") {
    return Response.json({ error: "Thiếu câu hỏi của người dùng." }, { status: 400 });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: { systemInstruction, temperature: 0.2 },
    });
    return Response.json({ reply: response.text?.trim() || fallbackAnswer });
  } catch (error) {
    console.error("Gemini error:", error);
    return Response.json(
      { error: "Trợ lý đang bận, bạn thử lại sau ít phút nhé." },
      { status: 502 },
    );
  }
}
