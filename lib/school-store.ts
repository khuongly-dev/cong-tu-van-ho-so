import "server-only";
import { connection } from "next/server";
import type { School } from "@/lib/mock-data";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Reads reference schools (`schools` table) for /admin/schools and /portal.
// This table is public data: an RLS policy lets anon/authenticated read it (select only),
// and nobody but the server (secret key) can insert, update or delete.

export async function listSchools(): Promise<School[]> {
  // Per-request data: no prerendering at build time, always read the latest version.
  await connection();
  const { data, error } = await supabaseAdmin()
    .from("schools")
    .select("id, name, country, min_gpa, min_ielts")
    .order("country")
    .order("name");
  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    country: row.country,
    minGpa: Number(row.min_gpa),
    minIelts: Number(row.min_ielts),
  }));
}
