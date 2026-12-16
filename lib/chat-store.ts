import "server-only";
import { createAdminClient } from "@supabase/server/core";
import type { Database } from "@/lib/database.types";

// Lưu và đọc lịch sử chat trên Supabase (bảng `conversations` + `messages`).
// Hai bảng bật RLS và không có policy nào, nên chỉ secret key (SUPABASE_SECRET_KEY,
// chỉ có trên server) đọc/ghi được. Trình duyệt không bao giờ gọi thẳng Supabase.
// `import "server-only"` làm build báo lỗi nếu lỡ import file này vào Client Component.

export interface StoredMessage {
  from: "user" | "bot";
  text: string;
}

let client: ReturnType<typeof createAdminClient<Database>> | undefined;

function db() {
  // Tạo lúc cần dùng (không tạo khi build) và dùng lại cho các request sau.
  client ??= createAdminClient<Database>();
  return client;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isConversationId(value: string | undefined): value is string {
  return !!value && UUID.test(value);
}

export async function createConversation(): Promise<string> {
  const { data, error } = await db().from("conversations").insert({}).select("id").single();
  if (error) throw error;
  return data.id;
}

/** Trả về null nếu cuộc trò chuyện không tồn tại (ví dụ cookie cũ đã bị xóa khỏi DB). */
export async function getMessages(conversationId: string, limit = 200): Promise<StoredMessage[] | null> {
  const { data: conversation, error: convError } = await db()
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .maybeSingle();
  if (convError) throw convError;
  if (!conversation) return null;

  // Lấy `limit` tin mới nhất rồi đảo lại cho đúng thứ tự thời gian.
  const { data, error } = await db()
    .from("messages")
    .select("sender, content")
    .eq("conversation_id", conversationId)
    .order("id", { ascending: false })
    .limit(limit);
  if (error) throw error;

  return data.reverse().map((row) => ({ from: row.sender === "user" ? "user" : "bot", text: row.content }));
}

export async function addMessage(conversationId: string, message: StoredMessage): Promise<void> {
  const { error } = await db()
    .from("messages")
    .insert({ conversation_id: conversationId, sender: message.from, content: message.text });
  if (error) throw error;
}
