import { Loader2, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatScore } from "@/lib/documents";
import { getScholarshipSuggestion, type ScholarshipInput } from "@/lib/scholarship-suggest";

// Scholarship suggestions found by the AI (function calling, see lib/scholarship-suggest.ts).
// An async Server Component placed inside <Suspense> in app/portal/page.tsx: the rest of the page
// shows immediately and this card appears once Gemini answers (about 10-20 seconds the first time, then read from the database).

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          Scholarship suggestions
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          The AI looks up scholarships at the schools whose minimum scores you meet and suggests the ones that fit.
          Requirements and awards come from the FlyHigh scholarship data.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  );
}

export function ScholarshipSuggestionsPlaceholder({ message }: { message: string }) {
  return (
    <Shell>
      <p className="text-sm text-muted-foreground">{message}</p>
    </Shell>
  );
}

export function ScholarshipSuggestionsLoading() {
  return (
    <Shell>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        The AI is looking up scholarships for you. This usually takes 10 to 20 seconds...
      </p>
    </Shell>
  );
}

export async function ScholarshipSuggestions({ profileId, input }: { profileId: string; input: ScholarshipInput }) {
  let result;
  try {
    result = await getScholarshipSuggestion(profileId, input);
  } catch (error) {
    console.error("Scholarship suggestion error:", error);
    return (
      <Shell>
        <p className="text-sm text-red-600">
          The scholarship assistant is overloaded, so there are no results yet. Please reload the page in a few minutes.
        </p>
      </Shell>
    );
  }

  return (
    <Shell>
      {result.summary && <p>{result.summary}</p>}
      {result.suggestions.map(({ scholarship, reason }) => (
        <div key={scholarship.id} className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-medium">
              {scholarship.name} <span className="font-normal text-muted-foreground">· {scholarship.schoolName}</span>
            </p>
            <p className="text-sm font-semibold text-primary">Award: {scholarship.support}</p>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Requirements:{" "}
            {[
              scholarship.minGpa !== null && `GPA from ${formatScore(scholarship.minGpa)}`,
              scholarship.minIelts !== null && `IELTS from ${formatScore(scholarship.minIelts)}`,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          {reason && <p className="mt-2 text-sm">{reason}</p>}
        </div>
      ))}
      {result.suggestions.length === 0 && (
        <p className="text-sm text-muted-foreground">No scholarship fits your current profile yet.</p>
      )}
      <p className="text-xs text-muted-foreground">
        Schools the AI looked up: {result.lookedUp.length ? result.lookedUp.join(", ") : "none"}. Suggestions are for
        reference only. Scholarship decisions are made by the schools.
      </p>
    </Shell>
  );
}
