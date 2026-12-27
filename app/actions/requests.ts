"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getLoginLink, sendApprovalWebhook } from "@/lib/make-webhook";
import { isRequestStatus } from "@/lib/quote";
import { updateRequestStatus } from "@/lib/request-store";

// Server Action for the Approve / Reject buttons at /admin/requests (components/admin/request-actions.tsx).
// Anyone can call this with a direct POST, so admin access must be checked INSIDE the function, not only by hiding the page.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setRequestStatus(
  id: string,
  status: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof id !== "string" || !UUID.test(id) || !isRequestStatus(status)) {
    return { ok: false, error: "Invalid data." };
  }

  try {
    if (!(await isAdmin())) {
      return { ok: false, error: "Your session has expired. Please reload the page to sign in again." };
    }
    const update = await updateRequestStatus(id, status);
    if (update.result === "not_found") return { ok: false, error: "This request was not found." };

    if (update.result === "changed" && status === "approved") {
      const { fullName, email } = update;
      // Runs after the result is returned, so the admin does not wait for Make.com.
      after(() =>
        sendApprovalWebhook({ full_name: fullName, email, login_link: getLoginLink() }),
      );
    }
  } catch (error) {
    console.error("Supabase error:", error);
    return { ok: false, error: "The update failed. Please try again." };
  }

  // Reload the current page's data so the table shows the new status.
  refresh();
  return { ok: true };
}
