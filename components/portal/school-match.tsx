import { Check, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatScore } from "@/lib/documents";
import type { SchoolMatchResult } from "@/lib/school-match";
import { cn } from "@/lib/utils";

// Kết quả đối chiếu điểm chuẩn (tính bằng code ở lib/school-match.ts).
// Mỗi trường hiện điểm của học viên đặt cạnh điểm chuẩn từng tiêu chí, để học viên tự kiểm tra lại.
// `matches` là null khi hồ sơ chưa đủ hoặc chưa hợp lệ; khi đó hiện `note`.
export function SchoolMatch({ matches, note }: { matches: SchoolMatchResult[] | null; note?: string }) {
  const passedCount = matches?.filter((m) => m.passed).length ?? 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Đối chiếu điểm chuẩn</CardTitle>
        <p className="text-sm text-muted-foreground">
          {matches
            ? `Bạn đạt yêu cầu ${passedCount}/${matches.length} trường. Đạt khi cả điểm học tập và IELTS đều bằng hoặc cao hơn điểm chuẩn.`
            : "So sánh điểm học tập và IELTS của bạn với điểm chuẩn từng trường."}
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
                  {school.country} · <span className={passed ? "text-green-700" : "text-red-600"}>{passed ? "Đạt" : "Chưa đạt"}</span>
                </p>
              </div>
            </div>
            <ul className="space-y-0.5 text-sm">
              {criteria.map((c) => (
                <li key={c.label} className={c.passed ? "text-muted-foreground" : "text-red-600"}>
                  {c.label}: {formatScore(c.studentScore)} {c.passed ? "≥" : "<"} {formatScore(c.required)}{" "}
                  {c.passed ? "(đạt)" : `(thiếu ${formatScore(Math.round((c.required - c.studentScore) * 100) / 100)})`}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
