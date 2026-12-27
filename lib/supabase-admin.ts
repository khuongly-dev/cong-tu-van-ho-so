import "server-only";
import { createAdminClient } from "@supabase/server/core";
import type { Database } from "@/lib/database.types";

// Supabase client using the secret key (SUPABASE_SECRET_KEY), which bypasses RLS. Server only:
// `import "server-only"` makes the build fail if a Client Component imports this file by mistake.
// The conversations, messages and requests tables have RLS on with no policies, so this is the ONLY way to access them.
// Student profiles (student_*) are only written here; they are read through lib/supabase-auth.ts so that RLS applies.

let client: ReturnType<typeof createAdminClient<Database>> | undefined;

export function supabaseAdmin() {
  // Created when first needed (not at build time) and reused for later requests.
  client ??= createAdminClient<Database>();
  return client;
}
