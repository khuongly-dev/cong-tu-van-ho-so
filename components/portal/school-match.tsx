import { Check, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatScore } from "@/lib/documents";
import type { SchoolMatchResult } from "@/lib/school-match";
import { cn } from "@/lib/utils";

// Results of the comparison with school requirements (computed in lib/school-match.ts).
// Each school shows the student's score next to the minimum for each criterion, so students can check it themselves.
// `matches` is null while the profile is incomplete or invalid; `note` is shown instead.
export function SchoolMatch({ matches, note }: { matches: SchoolMatchResult[] | null; note?: string }) {
  const passedCount = matches?.filter((m) => m.passed).length ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>School requirements check</CardTitle>
        <p className="text-sm text-muted-foreground">
          {matches
            ? `You meet the requirements of ${passedCount}/${matches.length} schools. To pass, both your GPA and IELTS must be equal to or above the minimum.`
            : "Compares your GPA and IELTS with each school's minimum scores."}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {!matches && <p className="text-sm text-muted-foreground">{note}</p>}
        {matches?.map(({ school, passed, criteria }) => (
          <div
            key={school.id}
            className={cn(
              "flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4",
              passed ? "border-green-200 bg-green-50" : "border-border bg-muted/30",
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full",
                  passed ? "bg-green-500 text-white" : "bg-gray-200 text-gray-500",
                )}
              >
                {passed ? <Check className="size-4" /> : <X className="size-4" />}
              </span>
              <div>
                <p className="font-medium">{school.name}</p>
                <p className="text-sm text-muted-foreground">
                  {school.country} · <span className={passed ? "text-green-700" : "text-red-600"}>{passed ? "Meets requirements" : "Below requirements"}</span>
                </p>
              </div>
            </div>
            <ul className="space-y-0.5 text-sm">
              {criteria.map((c) => (
                <li key={c.label} className={c.passed ? "text-muted-foreground" : "text-red-600"}>
                  {c.label}: {formatScore(c.studentScore)} {c.passed ? "≥" : "<"} {formatScore(c.required)}{" "}
                  {c.passed ? "(met)" : `(short by ${formatScore(Math.round((c.required - c.studentScore) * 100) / 100)})`}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
