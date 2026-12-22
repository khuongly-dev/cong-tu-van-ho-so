import { Loader2, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatScore } from "@/lib/documents";
import { getScholarshipSuggestion, type ScholarshipInput } from "@/lib/scholarship-suggest";

// Gợi ý học bổng do AI tìm (function calling, xem lib/scholarship-suggest.ts).
// Là Server Component async, đặt trong <Suspense> ở app/portal/page.tsx: phần còn lại của trang
// hiện ngay, thẻ này hiện sau khi Gemini trả lời (lần đầu khoảng 10-20 giây, các lần sau đọc từ DB).

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          Gợi ý học bổng
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          AI tự tra cứu học bổng của các trường bạn đã đạt và gợi ý học bổng phù hợp. Điều kiện và mức hỗ trợ lấy từ
          dữ liệu học bổng của DuHocVui.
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
        AI đang tra cứu học bổng cho bạn, thường mất 10 đến 20 giây...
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
          Hệ thống gợi ý học bổng đang quá tải nên chưa có kết quả. Bạn tải lại trang sau ít phút nhé.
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
            <p className="text-sm font-semibold text-primary">Hỗ trợ {scholarship.support.toLowerCase()}</p>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Điều kiện:{" "}
            {[
              scholarship.minGpa !== null && `điểm học tập từ ${formatScore(scholarship.minGpa)}`,
              scholarship.minIelts !== null && `IELTS từ ${formatScore(scholarship.minIelts)}`,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          {reason && <p className="mt-2 text-sm">{reason}</p>}
        </div>
      ))}
      {result.suggestions.length === 0 && (
        <p className="text-sm text-muted-foreground">Chưa có học bổng nào phù hợp với hồ sơ hiện tại.</p>
      )}
      <p className="text-xs text-muted-foreground">
        AI đã tra cứu: {result.lookedUp.length ? result.lookedUp.join(", ") : "không trường nào"}. Gợi ý chỉ để tham
        khảo, kết quả xét học bổng do trường quyết định.
      </p>
    </Shell>
  );
}
