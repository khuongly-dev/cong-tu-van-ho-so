import { CheckCircle2, TriangleAlert } from "lucide-react";
import { docTypeMeta, type ProfileCheck } from "@/lib/documents";

// Profile summary: is it complete, what is missing, what must be resubmitted (detailed reasons are on each document).
export function ProfileStatus({ check }: { check: ProfileCheck }) {
  if (check.complete) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-800">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
        <p>All 3 documents are submitted and all information was read. See your results below.</p>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
      <TriangleAlert className="mt-0.5 size-5 shrink-0" />
      <div className="space-y-1">
        <p className="font-medium">Your profile is not complete yet</p>
        {check.missing.length > 0 && (
          <p>Missing: {check.missing.map((t) => docTypeMeta[t].title).join(", ")}.</p>
        )}
        {check.needResubmit.length > 0 && (
          <p>
            Needs resubmission: {check.needResubmit.map((t) => docTypeMeta[t].title).join(", ")} (see the reasons on
            each document above).
          </p>
        )}
      </div>
    </div>
  );
}
