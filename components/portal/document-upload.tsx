"use client";

import React from "react";
import { FileText, IdCard, Medal, Upload, type LucideIcon } from "lucide-react";
import { uploadDocument } from "@/app/actions/documents";
import { DocStatusBadge } from "@/components/status-badge";
import { docTypeMeta, MAX_FILE_BYTES, type DocCheck, type DocType } from "@/lib/documents";
import { cn } from "@/lib/utils";

const icons: Record<DocType, LucideIcon> = { transcript: FileText, ielts: Medal, identity: IdCard };

// Ảnh chụp điện thoại thường vài MB: thu nhỏ còn cạnh dài tối đa 2400px (vẫn đủ nét để đọc chữ)
// trước khi gửi, để không vượt giới hạn 4 MB và gửi nhanh hơn.
const MAX_IMAGE_SIDE = 2400;

async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= MAX_FILE_BYTES / 2) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/jpeg", 0.9),
  );
}

function DocumentCard({ check }: { check: DocCheck }) {
  const meta = docTypeMeta[check.type];
  const Icon = icons[check.type];
  const inputId = React.useId();
  // Mỗi ô tự giữ trạng thái "đang đọc" (không dùng useTransition: các transition của 3 ô bị gộp chung,
  // ô này xong rồi vẫn hiện đang xử lý chờ ô khác). Next.js chạy các Server Action lần lượt,
  // nên khi chọn nhiều file liền nhau, file sau chờ file trước đọc xong.
  const [pendingName, setPendingName] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const pending = pendingName !== null;

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // cho phép chọn lại đúng file đó lần sau
    if (!file) return;
    setError(null);
    setPendingName(file.name);

    try {
      let body: Blob = file;
      if (meta.kind === "image") {
        try {
          body = await shrinkImage(file);
        } catch {
          setError("Trình duyệt không mở được ảnh này. Bạn dùng ảnh JPG hoặc PNG nhé.");
          return;
        }
      }
      if (body.size > MAX_FILE_BYTES) {
        setError("File lớn hơn 4 MB. Bạn nén lại hoặc quét với độ phân giải thấp hơn nhé.");
        return;
      }
      const formData = new FormData();
      formData.set("docType", check.type);
      formData.set("file", body, file.name);
      const result = await uploadDocument(formData);
      if (!result.ok) setError(result.error);
    } catch {
      setError("Không kết nối được tới máy chủ, bạn thử lại nhé.");
    } finally {
      setPendingName(null);
    }
  }

  const status = pending ? "dang_xu_ly" : check.status;
  const fileName = pendingName ?? check.fileName;

  return (
    <div>
      <label
        htmlFor={inputId}
        className={cn(
          "flex aspect-video flex-col items-center justify-center gap-2 rounded-xl bg-foreground/5 p-6 text-center transition-colors",
          pending ? "cursor-wait" : "cursor-pointer hover:bg-foreground/10",
          status === "can_nop_lai" && "bg-red-50 hover:bg-red-100",
        )}
      >
        <Icon className="size-7 text-muted-foreground" />
        <span className="max-w-full truncate px-4 text-xs text-muted-foreground">
          {pending ? `Đang đọc ${fileName}...` : (fileName ?? "Chưa chọn file")}
        </span>
        {!pending && (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
            <Upload className="size-3.5" />
            {check.status === "chua_nop" ? "Chọn file để tải lên" : "Tải file khác"}
          </span>
        )}
      </label>
      <input
        id={inputId}
        type="file"
        accept={meta.accept}
        className="sr-only"
        disabled={pending}
        onChange={onChange}
      />

      <div className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold text-foreground">{meta.title}</h3>
          <DocStatusBadge status={status} />
        </div>
        {error ? (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : !pending && check.problems.length > 0 ? (
          <div className="mt-3 text-sm">
            <p className="font-medium text-red-700">Cần nộp lại vì:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-red-600">
              {check.problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-3 text-balance text-sm text-muted-foreground">
            {pending ? "Hệ thống đang đọc file, mỗi file thường mất 10 đến 30 giây." : meta.hint}
          </p>
        )}
      </div>
    </div>
  );
}

export function DocumentUpload({ checks }: { checks: DocCheck[] }) {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      {checks.map((check) => (
        <DocumentCard key={check.type} check={check} />
      ))}
    </div>
  );
}
