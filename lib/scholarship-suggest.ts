import "server-only";
import type { Content, FunctionCall } from "@google/genai";
import { formatScore } from "@/lib/documents";
import { generateWithRetry } from "@/lib/gemini";
import type { School } from "@/lib/mock-data";
import { listScholarshipsBySchool, type Scholarship } from "@/lib/scholarship-store";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseAuth } from "@/lib/supabase-auth";

// Gợi ý học bổng bằng FUNCTION CALLING của Gemini.
// Code không viết luật "học bổng nào hợp với ai". Gemini được đưa điểm của học viên, danh sách trường
// học viên đã đạt (tính bằng code ở lib/school-match.ts) và một công cụ `tra_cuu_hoc_bong`;
// chính Gemini quyết định cần tra cứu trường nào và học bổng nào phù hợp.
// Code chỉ làm 2 việc: chạy công cụ khi Gemini gọi (đọc bảng `scholarships`), và bỏ những gợi ý
// không có trong kết quả tra cứu (phòng AI bịa ra học bổng không tồn tại).
// Gửi cho Gemini chỉ có điểm số, KHÔNG gửi họ tên, ngày sinh hay số giấy tờ.

export interface ScholarshipInput {
  gpa: number;
  ielts: { overall: number; listening: number; reading: number; writing: number; speaking: number };
  passedSchools: School[];
}

export interface ScholarshipSuggestion {
  summary: string;
  suggestions: { scholarship: Scholarship; reason: string }[];
  /** Các trường Gemini đã chọn tra cứu, theo thứ tự gọi công cụ. */
  lookedUp: string[];
}

const TOOL_NAME = "tra_cuu_hoc_bong";
const MAX_ROUNDS = 4;

const outputSchema = {
  type: "object",
  properties: {
    summary: { type: "string", description: "Tóm tắt 1-2 câu cho học viên, tiếng Việt, xưng 'bạn'." },
    suggestions: {
      type: "array",
      description: "Học bổng gợi ý, chỉ lấy từ kết quả công cụ tra cứu. Rỗng nếu không có học bổng phù hợp.",
      items: {
        type: "object",
        properties: {
          scholarshipName: { type: "string", description: "Tên học bổng, chép đúng như kết quả tra cứu." },
          reason: { type: "string", description: "Vì sao phù hợp, nêu điều kiện so với điểm của học viên." },
        },
        required: ["scholarshipName", "reason"],
      },
    },
  },
  required: ["summary", "suggestions"],
};

async function runSuggestion(input: ScholarshipInput): Promise<ScholarshipSuggestion> {
  const schoolsByName = new Map(input.passedSchools.map((s) => [s.name, s]));
  const { ielts } = input;

  const tools = [
    {
      functionDeclarations: [
        {
          name: TOOL_NAME,
          description:
            "Tra cứu danh sách học bổng của MỘT trường: tên học bổng, điều kiện tối thiểu (điểm học tập thang 10, IELTS; null là không yêu cầu) và mức hỗ trợ.",
          parametersJsonSchema: {
            type: "object",
            properties: {
              ten_truong: {
                type: "string",
                enum: [...schoolsByName.keys()],
                description: "Tên trường cần tra cứu, chọn trong các trường học viên đã đạt yêu cầu.",
              },
            },
            required: ["ten_truong"],
          },
        },
      ],
    },
  ];

  const contents: Content[] = [
    {
      role: "user",
      parts: [
        {
          text: `Bạn là chuyên viên tư vấn học bổng của DuHocVui.
Hồ sơ học viên (đã trích từ giấy tờ và đã kiểm tra hợp lệ):
- Điểm học tập tổng kết: ${formatScore(input.gpa)} / 10
- IELTS: tổng ${formatScore(ielts.overall)} (Nghe ${formatScore(ielts.listening)}, Đọc ${formatScore(ielts.reading)}, Viết ${formatScore(ielts.writing)}, Nói ${formatScore(ielts.speaking)})
Các trường học viên đã đạt điểm chuẩn: ${[...schoolsByName.keys()].join(", ")}.

Hãy dùng công cụ ${TOOL_NAME} để tra cứu học bổng của những trường bạn thấy cần, rồi gợi ý các học bổng học viên đủ điều kiện.
Chỉ dựa vào kết quả tra cứu, không dùng kiến thức bên ngoài, không bịa học bổng. Viết tiếng Việt, không dùng Markdown.`,
        },
      ],
    },
  ];

  const found = new Map<string, Scholarship>(); // tên học bổng -> dữ liệu thật từ DB
  const lookedUp: string[] = [];

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await generateWithRetry({
      contents,
      config: { tools, responseMimeType: "application/json", responseJsonSchema: outputSchema, temperature: 0 },
    });
    const calls: FunctionCall[] = response.functionCalls ?? [];

    if (calls.length === 0) {
      const raw = JSON.parse(response.text ?? "{}") as {
        summary?: unknown;
        suggestions?: { scholarshipName?: unknown; reason?: unknown }[];
      };
      const suggestions = (Array.isArray(raw.suggestions) ? raw.suggestions : []).flatMap((s) => {
        // Chỉ giữ học bổng có thật trong kết quả tra cứu; mức hỗ trợ và điều kiện hiển thị lấy từ DB, không lấy từ AI.
        const scholarship = typeof s?.scholarshipName === "string" ? found.get(s.scholarshipName.trim()) : undefined;
        return scholarship ? [{ scholarship, reason: typeof s.reason === "string" ? s.reason : "" }] : [];
      });
      const unique = suggestions.filter((s, i) => suggestions.findIndex((x) => x.scholarship.id === s.scholarship.id) === i);
      return { summary: typeof raw.summary === "string" ? raw.summary : "", suggestions: unique, lookedUp };
    }

    // Giữ nguyên lượt trả lời của model (gồm chữ ký suy nghĩ Gemini 3 cần) rồi gửi kết quả công cụ.
    const modelTurn = response.candidates?.[0]?.content;
    if (modelTurn) contents.push(modelTurn);
    const parts = await Promise.all(
      calls.map(async (call) => {
        const name = typeof call.args?.ten_truong === "string" ? call.args.ten_truong : "";
        const school = schoolsByName.get(name);
        let result: unknown;
        if (call.name !== TOOL_NAME || !school) {
          result = { error: "Không có trường này trong danh sách học viên đã đạt." };
        } else {
          lookedUp.push(school.name);
          const scholarships = await listScholarshipsBySchool(school.id);
          scholarships.forEach((s) => found.set(s.name, s));
          result = {
            truong: school.name,
            hoc_bong: scholarships.map((s) => ({
              ten: s.name,
              diem_hoc_tap_toi_thieu: s.minGpa,
              ielts_toi_thieu: s.minIelts,
              muc_ho_tro: s.support,
            })),
          };
        }
        return { functionResponse: { id: call.id, name: call.name, response: { result } } };
      }),
    );
    contents.push({ role: "user", parts });
  }

  throw new Error("Gemini gọi công cụ quá nhiều lượt mà chưa trả lời.");
}

/**
 * Gợi ý học bổng cho hồ sơ, lưu lại trong `student_profiles` (private). Đầu vào không đổi thì dùng lại
 * kết quả đã lưu, không gọi Gemini lần nữa. Lưu ý: sửa bảng `scholarships` không tự làm mới gợi ý cũ.
 */
export async function getScholarshipSuggestion(profileId: string, input: ScholarshipInput): Promise<ScholarshipSuggestion> {
  const key = JSON.stringify({
    gpa: input.gpa,
    ielts: input.ielts,
    schools: input.passedSchools.map((s) => s.id).sort(),
  });

  // Đọc bằng quyền người đăng nhập (RLS), ghi bằng secret key. Xem lib/student-store.ts.
  const { data: cached, error } = await (await supabaseAuth())
    .from("student_profiles")
    .select("scholarship_key, scholarship_suggestion")
    .eq("id", profileId)
    .maybeSingle();
  if (error) throw error;
  if (cached?.scholarship_key === key && cached.scholarship_suggestion) {
    return cached.scholarship_suggestion as unknown as ScholarshipSuggestion;
  }

  const suggestion = await runSuggestion(input);
  const { error: saveError } = await supabaseAdmin()
    .from("student_profiles")
    .update({
      scholarship_key: key,
      scholarship_suggestion: JSON.parse(JSON.stringify(suggestion)),
      scholarship_suggested_at: new Date().toISOString(),
    })
    .eq("id", profileId);
  if (saveError) console.error("Supabase error:", saveError); // vẫn hiển thị gợi ý dù chưa lưu được
  return suggestion;
}
