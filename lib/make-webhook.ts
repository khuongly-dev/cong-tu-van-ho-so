import "server-only";

// Notifies Make.com of new events, after the data has been saved to Supabase:
// - bao_gia_moi (new quote): a customer submitted the quote form (app/actions/quote.ts)
// - da_duyet (approved): an admin clicked Approve (app/actions/requests.ts)
// The event names stay in Vietnamese because the Make.com scenario may filter on them; change both sides together.
// Both events can share one webhook address, and the scenario tells them apart by the `event` field.
// The addresses are server-side environment variables: anyone who knows one could send fake data.

export interface QuoteWebhookPayload {
  full_name: string;
  email: string;
  /** Package name for display, for example "Comprehensive". */
  package: string;
  /** Price in VND, as a number. */
  quote: number;
}

export interface ApprovalWebhookPayload {
  /** null for requests sent before the form had a name field. */
  full_name: string | null;
  email: string;
  login_link: string;
}

/**
 * Sign-in link sent to the customer when their request is approved.
 * Points to the sign-in page (app/login/page.tsx); in Make.com, the email button uses the `login_link` field.
 * When approving from a local machine, set NEXT_PUBLIC_SITE_URL, otherwise the customer receives a localhost link.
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

/** Never throws: the data is already saved, so a webhook failure is only logged. */
async function postToMake(
  envName: "MAKE_QUOTE_WEBHOOK_URL" | "MAKE_APPROVAL_WEBHOOK_URL",
  body: { event: string },
): Promise<void> {
  const url = process.env[envName];
  if (!url) {
    console.warn(`${envName} is not set, skipping webhook ${body.event}.`);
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
      console.error(`Webhook ${body.event} failed: HTTP ${res.status}`, (await res.text()).slice(0, 200));
    }
  } catch (error) {
    console.error(`Could not send webhook ${body.event}:`, error);
  }
}
