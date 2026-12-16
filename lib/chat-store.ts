import "server-only";
import { connection } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabase-admin";

// Lưu và đọc lịch sử chat trên Supabase (bảng `conversations` + `messages`).
// Hai bảng bật RLS và không có policy nào, nên chỉ secret key (SUPABASE_SECRET_KEY,
// chỉ có trên server, xem lib/supabase-admin.ts) đọc/ghi được. Trình duyệt không bao giờ gọi thẳng Supabase.

export interface StoredMessage {
  from: "user" | "bot";
  text: string;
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

// ---- Dành cho trang admin (/admin/conversations) ----
// `connection()` báo cho Next.js đây là dữ liệu theo từng request: không prerender lúc build,
// mỗi lần mở trang đều đọc dữ liệu mới nhất từ database.

export interface ConversationSummary {
  id: string;
  channel: string;
  startedAt: string;
  messageCount: number;
  lastMessageAt: string | null;
  firstQuestion: string | null;
}

export interface AdminMessage extends StoredMessage {
  createdAt: string;
}

export async function listConversations(limit = 100): Promise<ConversationSummary[]> {
  await connection();
  const { data, error } = await db()
    .from("conversation_summaries")
    .select("*")
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .order("started_at", { ascending: false })
    .limit(limit);
  if (error) throw error;

  return data.map((row) => ({
    id: row.id!,
    channel: row.channel ?? "Web",
    startedAt: row.started_at!,
    messageCount: row.message_count ?? 0,
    lastMessageAt: row.last_message_at,
    firstQuestion: row.first_question,
  }));
}

/** Trả về null nếu không có cuộc trò chuyện với mã này. */
export async function getConversationDetail(
  conversationId: string,
): Promise<{ summary: ConversationSummary; messages: AdminMessage[] } | null> {
  await connection();
  if (!isConversationId(conversationId)) return null;

  const [summaryResult, messagesResult] = await Promise.all([
    db().from("conversation_summaries").select("*").eq("id", conversationId).maybeSingle(),
    db()
      .from("messages")
      .select("sender, content, created_at")
      .eq("conversation_id", conversationId)
      .order("id", { ascending: true }),
  ]);
  if (summaryResult.error) throw summaryResult.error;
  if (messagesResult.error) throw messagesResult.error;
  const row = summaryResult.data;
  if (!row) return null;

  return {
    summary: {
      id: row.id!,
      channel: row.channel ?? "Web",
      startedAt: row.started_at!,
      messageCount: row.message_count ?? 0,
      lastMessageAt: row.last_message_at,
      firstQuestion: row.first_question,
    },
    messages: messagesResult.data.map((m) => ({
      from: m.sender === "user" ? "user" : "bot",
      text: m.content,
      createdAt: m.created_at,
    })),
  };
}
