import { DocStatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  docFields,
  docTypeMeta,
  docTypes,
  formatDate,
  formatScore,
  type DocumentSet,
  type ProfileCheck,
} from "@/lib/documents";
import { cn } from "@/lib/utils";

// Everything Gemini read from each document. Fields that could not be read show "Could not read".
export function ExtractedInfo({ docs, check }: { docs: DocumentSet; check: ProfileCheck }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Extracted information</CardTitle>
        <p className="text-sm text-muted-foreground">
          This is what the system read from your documents. Please check that it is correct.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {docTypes.map((type) => {
          const doc = docs[type];
          const data = doc?.data as Record<string, string | number | null> | undefined;
          return (
            <section key={type}>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium">{docTypeMeta[type].title}</h3>
                <DocStatusBadge status={check.docs[type].status} />
              </div>
              {!doc ? (
                <p className="mt-2 text-sm text-muted-foreground">Not submitted.</p>
              ) : doc.data.isExpectedDocument === false ? (
                <p className="mt-2 text-sm text-red-600">
                  The submitted file does not appear to be the expected {docTypeMeta[type].noun}.
                </p>
              ) : (
                <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {docFields[type].map((field) => {
                    const value = data?.[field.key as string];
                    const text =
                      value === null || value === undefined
                        ? null
                        : field.kind === "date"
                          ? formatDate(String(value))
                          : typeof value === "number"
                            ? formatScore(value)
                            : value;
                    return (
                      <div key={field.key as string} className="rounded-lg bg-muted/40 p-3">
                        <dt className="text-xs text-muted-foreground">{field.label}</dt>
                        <dd className={cn("mt-1 text-base font-medium", text === null && "text-red-600")}>
                          {text ?? "Could not read"}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
            </section>
          );
        })}
      </CardContent>
    </Card>
  );
}
