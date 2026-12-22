import { CheckCircle2, TriangleAlert } from "lucide-react";
import { docTypeMeta, type ProfileCheck } from "@/lib/documents";

// Tóm tắt hồ sơ: đã đủ chưa, còn thiếu loại nào, loại nào cần nộp lại (lý do chi tiết ở từng ô giấy tờ).
export function ProfileStatus({ check }: { check: ProfileCheck }) {
  if (check.complete) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-green-800">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
        <p>Hồ sơ đã đủ 3 loại giấy tờ và đọc được đầy đủ thông tin. Xem kết quả bên dưới nhé.</p>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
      <TriangleAlert className="mt-0.5 size-5 shrink-0" />
      <div className="space-y-1">
        <p className="font-medium">Hồ sơ chưa hoàn tất</p>
        {check.missing.length > 0 && (
          <p>Còn thiếu: {check.missing.map((t) => docTypeMeta[t].title).join(", ")}.</p>
        )}
        {check.needResubmit.length > 0 && (
          <p>
            Cần nộp lại: {check.needResubmit.map((t) => docTypeMeta[t].title).join(", ")} (xem lý do ở từng giấy tờ
            phía trên).
          </p>
        )}
      </div>
    </div>
  );
}
