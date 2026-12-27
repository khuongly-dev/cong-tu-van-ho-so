import "server-only";
import { GoogleGenAI, type GenerateContentParameters, type GenerateContentResponse } from "@google/genai";

// Calls Gemini for the heavier tasks (reading documents, suggesting scholarships). Runs on the server: GEMINI_API_KEY
// never reaches the browser. The homepage chatbot uses its own lite model (app/api/chat/route.ts).

// Flash, not lite: when tested with a blurry ID photo, the lite model invented a name and document number,
// while Flash returned null as instructed. The second model is only used when the first is overloaded.
const MODELS = ["gemini-3.5-flash", "gemini-3.8-flash"];

// Each call may take up to 45 seconds: when Gemini is overloaded a request can hang while the student waits.
// At most 2 calls (main model, then fallback) + a 2-second pause, well within the 120-second maxDuration of /portal.
const TIMEOUT_MS = 45_000;

let client: GoogleGenAI | undefined;

/** Whether an error is worth retrying: overloaded (503), rate limited (429), other server errors (5xx) or timeout (no status). */
function isRetryable(error: unknown): boolean {
  const status = (error as { status?: number }).status;
  return status === undefined || status === 429 || status >= 500;
}

/** Calls the main model; if it is overloaded, fails or exceeds 45 seconds, waits 2 seconds and switches to the fallback model. */
export async function generateWithRetry(
  request: Omit<GenerateContentParameters, "model">,
): Promise<GenerateContentResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured on the server.");
  // Turn off the SDK's own retries so this function controls the total waiting time.
  client ??= new GoogleGenAI({ apiKey, httpOptions: { timeout: TIMEOUT_MS, retryOptions: { attempts: 1 } } });

  let lastError: unknown;
  for (const [i, model] of MODELS.entries()) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, 2000));
    try {
      return await client.models.generateContent({ model, ...request });
    } catch (error) {
      lastError = error;
      console.warn(`Gemini ${model} failed, ${i + 1 < MODELS.length ? "switching to the fallback model" : "giving up"}:`, (error as Error).message?.slice(0, 200));
      if (!isRetryable(error)) throw error;
    }
  }
  throw lastError;
}
