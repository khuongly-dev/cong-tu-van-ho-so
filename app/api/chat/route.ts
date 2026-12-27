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

// Runs on the server: the API key is never sent to the browser.
// The "lite" model answers quickly (about 1 second), which is enough for answering from a fixed QnA list.
const MODEL = "gemini-3.5-flash-lite";

const systemInstruction = `You are the virtual assistant of FlyHigh, a study abroad application service.

ALLOWED SOURCES OF INFORMATION (only these 2):
(a) The QnA LIST below: information about the service.
(b) The current conversation: what the user has said (name, needs, earlier questions...) and what you have answered.

MANDATORY RULES:
1. Do not use outside knowledge, guess, or invent figures, school names, timings or policies beyond the 2 sources above.
2. Read the whole conversation to understand follow-up questions. For example "what about the other package?", "and that one?" or "how much more?" continue the topic just discussed.
3. If a question means the same as one in the QnA list (even if worded differently), answer with the matching answer. You may rephrase it naturally, and compare, add, subtract or summarise directly from the QnA data (for example the price difference between the 2 packages), but do not add new information.
4. For questions about the conversation itself (for example "what is my name?", "what did I ask earlier?", "what did you just say?"), answer from the chat history.
5. Only when a question can NOT be answered from the 2 sources above, reply with exactly: "${fallbackAnswer}"
6. Reply to small talk (hello, thank you...) briefly and politely, and invite the user to ask a question. If the user has given their name, you may use it.
7. Always reply in English, in a friendly tone, even if earlier messages are in another language. Do not use Markdown.

QnA LIST:
${qna.map((item, i) => `${i + 1}. Question: ${item.question}\n   Answer: ${item.answer}`).join("\n")}`;

// Chat history lives in Supabase (see lib/chat-store.ts), not in the browser.
// The browser only keeps an httpOnly cookie with the conversation id (JavaScript on the page cannot read it),
// so visitors who close the browser and come back still see their conversation.
const COOKIE = "flyhigh_chat";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

// These limits only block abnormal input; a normal chat never reaches them.
const MAX_MESSAGES = 200;
const MAX_CHARS = 1000;

async function readConversationId() {
  const value = (await cookies()).get(COOKIE)?.value;
  return isConversationId(value) ? value : undefined;
}

// GET /api/chat: returns the history of the conversation tied to the cookie (empty if there is none).
export async function GET() {
  const conversationId = await readConversationId();
  if (!conversationId) return Response.json({ messages: [] });

  try {
    const messages = await getMessages(conversationId, MAX_MESSAGES);
    return Response.json({ messages: messages ?? [] });
  } catch (error) {
    console.error("Supabase error:", error);
    return Response.json({ error: "Could not load the chat history." }, { status: 500 });
  }
}

// POST /api/chat { message }: saves the question, sends the full history from the database to Gemini, saves the answer.
export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "GEMINI_API_KEY is not configured on the server." }, { status: 500 });
  }

  let question: string;
  try {
    const body = await request.json();
    question = typeof body.message === "string" ? body.message.trim().slice(0, MAX_CHARS) : "";
    if (!question) throw new Error();
  } catch {
    return Response.json({ error: "Invalid request data." }, { status: 400 });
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
    // Save the question before calling Gemini so it is not lost if Gemini fails.
    await addMessage(conversationId, { from: "user", text: question });
  } catch (error) {
    console.error("Supabase error:", error);
    return Response.json({ error: "Your message could not be saved. Please try again." }, { status: 500 });
  }

  // Gemini requires the first turn to come from the user, and consecutive turns by the same side are merged
  // (this happens when Gemini failed last time, so only the question was saved).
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
      { error: "The assistant is busy. Please try again in a few minutes." },
      { status: 502 },
    );
  }

  try {
    await addMessage(conversationId, { from: "bot", text: reply });
  } catch (error) {
    // Still answer the visitor; only log that the answer could not be saved.
    console.error("Supabase error:", error);
  }
  return Response.json({ reply });
}
