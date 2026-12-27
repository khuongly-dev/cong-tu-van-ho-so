import "server-only";
import { docTypes, parseDocData, type DocDataMap, type DocType, type DocumentSet } from "@/lib/documents";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseAuth } from "@/lib/supabase-auth";

// Student profiles (`student_profiles` table) and submitted documents (`student_documents` table).
// Personal data, protected by RLS in the database itself:
// - READ as the signed-in user (supabaseAuth): the policy only returns rows whose id matches that account,
//   so even if the code passes someone else's profile id by mistake, nothing comes back.
// - WRITE with the server's secret key (supabaseAdmin): students have no write access, so they cannot edit their own scores.
//
// The profile id is the id of the signed-in account (getCurrentUser in lib/supabase-auth.ts): one profile per person,
// available from any device. Always take the id from the session, never from the browser.

/** Creates the account's profile if it does not exist yet. Call before saving a document. */
export async function ensureProfile(userId: string): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("student_profiles")
    .upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw error;
}

export async function getDocuments(profileId: string): Promise<DocumentSet> {
  const { data, error } = await (await supabaseAuth())
    .from("student_documents")
    .select("doc_type, file_name, extracted, uploaded_at")
    .eq("profile_id", profileId);
  if (error) throw error;

  const docs: DocumentSet = {};
  for (const row of data) {
    const type = row.doc_type as DocType;
    if (!docTypes.includes(type)) continue;
    // Clean again on read, in case of old data or manual edits in the database.
    (docs as Record<DocType, unknown>)[type] = {
      fileName: row.file_name,
      uploadedAt: row.uploaded_at,
      data: parseDocData(type, row.extracted),
    };
  }
  return docs;
}

/** Saves (or overwrites on resubmission) one document of a profile. */
export async function saveDocument<T extends DocType>(
  profileId: string,
  type: T,
  fileName: string,
  data: DocDataMap[T],
): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("student_documents")
    .upsert(
      {
        profile_id: profileId,
        doc_type: type,
        file_name: fileName,
        extracted: { ...data },
        uploaded_at: new Date().toISOString(),
      },
      { onConflict: "profile_id,doc_type" },
    );
  if (error) throw error;
}
