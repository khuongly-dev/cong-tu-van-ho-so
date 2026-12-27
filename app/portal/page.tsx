import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { DocumentUpload } from "@/components/portal/document-upload";
import { ExtractedInfo } from "@/components/portal/extracted-info";
import { ProfileStatus } from "@/components/portal/profile-status";
import {
  ScholarshipSuggestions,
  ScholarshipSuggestionsLoading,
  ScholarshipSuggestionsPlaceholder,
} from "@/components/portal/scholarship-suggestions";
import { SchoolMatch } from "@/components/portal/school-match";
import { checkProfile, docTypes } from "@/lib/documents";
import { matchSchools } from "@/lib/school-match";
import { listSchools } from "@/lib/school-store";
import { getDocuments } from "@/lib/student-store";
import { getCurrentUser } from "@/lib/supabase-auth";

// Gemini takes about 10-30 seconds to read a file and 10-20 seconds to suggest scholarships, plus retries when overloaded.
// This limit applies to both the page and the upload Server Action that runs on it.
export const maxDuration = 120;

export default async function PortalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // The profile id is the id of the signed-in account (see lib/student-store.ts).
  const profileId = user.id;
  const [docs, schools] = await Promise.all([
    getDocuments(profileId),
    listSchools(),
  ]);
  const check = checkProfile(docs);

  // Only compare with school requirements once all 3 documents are submitted and valid (plain number comparison, see lib/school-match.ts).
  const gpa = docs.transcript?.data.gpa;
  const ielts = docs.ielts?.data.overall;
  const matches = check.complete && gpa != null && ielts != null ? matchSchools({ gpa, ielts }, schools) : null;

  // Scholarship suggestions (AI, function calling) only run once there is a match result with at least 1 school passed.
  const passedSchools = matches?.filter((m) => m.passed).map((m) => m.school) ?? [];
  const bands = docs.ielts?.data;
  const scholarshipInput =
    matches && passedSchools.length > 0 && gpa != null && ielts != null && bands
      ? {
          gpa,
          ielts: {
            overall: ielts,
            listening: bands.listening!,
            reading: bands.reading!,
            writing: bands.writing!,
            speaking: bands.speaking!,
          },
          passedSchools,
        }
      : null;

  const name =
    (check.docs.identity.status === "valid" && docs.identity?.data.fullName) ||
    docs.transcript?.data.fullName ||
    user.name ||
    "there";

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 pb-24 pt-32">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
          <div>
            <p className="text-sm text-muted-foreground">Hello,</p>
            <h1 className="text-2xl font-medium tracking-tight">{name}</h1>
            {user.email && <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>}
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline">
              <LogOut className="size-4" />
              Sign out
            </Button>
          </form>
        </div>

        <section className="mt-10">
          <h2 className="text-lg font-medium">Required documents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Submit the 3 documents below. The system extracts the information and compares your scores with school
            requirements for you.
          </p>

          <div className="mt-6">
            <DocumentUpload checks={docTypes.map((type) => check.docs[type])} />
          </div>

          <div className="mt-8">
            <ProfileStatus check={check} />
          </div>
        </section>

        <section className="mt-12 space-y-6">
          <ExtractedInfo docs={docs} check={check} />
          <SchoolMatch
            matches={matches}
            note="Results appear here as soon as all 3 documents are submitted and valid."
          />
          {scholarshipInput ? (
            <Suspense fallback={<ScholarshipSuggestionsLoading />}>
              <ScholarshipSuggestions profileId={profileId} input={scholarshipInput} />
            </Suspense>
          ) : (
            <ScholarshipSuggestionsPlaceholder
              message={
                matches
                  ? "You do not meet any school's minimum scores yet, so there are no scholarships to suggest."
                  : "Scholarship suggestions appear once your profile is valid and you meet at least one school's minimum scores."
              }
            />
          )}
        </section>
      </main>
    </>
  );
}
