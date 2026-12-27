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

// Gemini đọc 1 file mất khoảng 10-30 giây, gợi ý học bổng khoảng 10-20 giây, cộng thời gian thử lại khi quá tải.
// Giới hạn này áp dụng cho cả trang và Server Action upload chạy trên trang này.
export const maxDuration = 120;

export default async function PortalPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Mã hồ sơ là id của tài khoản đăng nhập (xem lib/student-store.ts).
  const profileId = user.id;
  const [docs, schools] = await Promise.all([
    getDocuments(profileId),
    listSchools(),
  ]);
  const check = checkProfile(docs);

  // Chỉ đối chiếu điểm chuẩn khi hồ sơ đã đủ 3 giấy tờ và đều hợp lệ (phép so sánh số, xem lib/school-match.ts).
  const gpa = docs.transcript?.data.gpa;
  const ielts = docs.ielts?.data.overall;
  const matches = check.complete && gpa != null && ielts != null ? matchSchools({ gpa, ielts }, schools) : null;

  // Gợi ý học bổng (AI, function calling) chỉ chạy khi đã có kết quả đối chiếu và đạt ít nhất 1 trường.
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
    (check.docs.identity.status === "hop_le" && docs.identity?.data.fullName) ||
    docs.transcript?.data.fullName ||
    user.name ||
    "bạn";

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-6 pb-24 pt-32">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-6">
          <div>
            <p className="text-sm text-muted-foreground">Xin chào,</p>
            <h1 className="text-2xl font-medium tracking-tight">{name}</h1>
            {user.email && <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>}
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline">
              <LogOut className="size-4" />
              Đăng xuất
            </Button>
          </form>
        </div>

        <section className="mt-10">
          <h2 className="text-lg font-medium">Giấy tờ cần nộp</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Nộp đủ 3 loại giấy tờ dưới đây, hệ thống sẽ tự trích xuất thông tin và đối chiếu điểm chuẩn giúp bạn.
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
            note="Kết quả đối chiếu sẽ hiện ngay khi hồ sơ đủ 3 giấy tờ và tất cả đều hợp lệ."
          />
          {scholarshipInput ? (
            <Suspense fallback={<ScholarshipSuggestionsLoading />}>
              <ScholarshipSuggestions profileId={profileId} input={scholarshipInput} />
            </Suspense>
          ) : (
            <ScholarshipSuggestionsPlaceholder
              message={
                matches
                  ? "Bạn chưa đạt điểm chuẩn trường nào nên chưa có học bổng để gợi ý."
                  : "Gợi ý học bổng sẽ hiện khi hồ sơ hợp lệ và bạn đạt điểm chuẩn ít nhất một trường."
              }
            />
          )}
        </section>
      </main>
    </>
  );
}
