import "server-only";
import { connection } from "next/server";
import { fromDb, toDb } from "@/lib/db-codes";
import type { RequestStatus, ServicePackage } from "@/lib/quote";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Reads quote requests and changes their status (`requests` table) for /admin/requests.
// The table has RLS on with no policies, so only the server's secret key can access it (see lib/supabase-admin.ts).
// New requests are created in app/actions/quote.ts. Stored codes are translated by lib/db-codes.ts.

export interface QuoteRequest {
  id: string;
  /** null for requests sent before the form had a name field. */
  fullName: string | null;
  country: string;
  degreeLevel: string;
  package: ServicePackage;
  quote: number;
  email: string;
  phone: string;
  status: RequestStatus;
  createdAt: string;
}

export async function listRequests(limit = 200): Promise<QuoteRequest[]> {
  // Per-request data: no prerendering at build time, always read the latest version.
  await connection();
  const { data, error } = await supabaseAdmin()
    .from("requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    country: fromDb.country(row.country),
    degreeLevel: fromDb.degreeLevel(row.degree_level),
    package: fromDb.servicePackage(row.package),
    quote: row.quote,
    email: row.email,
    phone: row.phone,
    status: fromDb.requestStatus(row.status),
    createdAt: row.created_at,
  }));
}

export type StatusUpdate =
  | { result: "changed"; fullName: string | null; email: string }
  | { result: "unchanged" }
  | { result: "not_found" };

/**
 * Changes the status of a request. Returns "changed" only when the status really changed, so clicking Approve twice
 * in a row (or from two tabs) does not notify the customer twice.
 */
export async function updateRequestStatus(id: string, status: RequestStatus): Promise<StatusUpdate> {
  const dbStatus = toDb.requestStatus[status];
  const { data, error } = await supabaseAdmin()
    .from("requests")
    .update({ status: dbStatus })
    .eq("id", id)
    .neq("status", dbStatus)
    .select("full_name, email")
    .maybeSingle();
  if (error) throw error;
  if (data) return { result: "changed", fullName: data.full_name, email: data.email };

  const existing = await supabaseAdmin().from("requests").select("id").eq("id", id).maybeSingle();
  if (existing.error) throw existing.error;
  return { result: existing.data ? "unchanged" : "not_found" };
}
