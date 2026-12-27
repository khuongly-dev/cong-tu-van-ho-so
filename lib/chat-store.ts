import "server-only";
import { connection } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabase-admin";

// Stores and reads chat history in Supabase (`conversations` + `messages` tables).
// Both tables have RLS on with no policies, so only the secret key (SUPABASE_SECRET_KEY,
// server only, see lib/supabase-admin.ts) can access them. The browser never calls Supabase directly.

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

/** Returns null if the conversation does not exist (for example an old cookie whose row was deleted). */
export async function getMessages(conversationId: string, limit = 200): Promise<StoredMessage[] | null> {
  const { data: conversation, error: convError } = await db()
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .maybeSingle();
  if (convError) throw convError;
  if (!conversation) return null;

  // Take the latest `limit` messages, then reverse them into chronological order.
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

// ---- For the admin pages (/admin/conversations) ----
// `connection()` tells Next.js this is per-request data: no prerendering at build time,
// every page view reads the latest data from the database.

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

/** Returns null if there is no conversation with this id. */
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
