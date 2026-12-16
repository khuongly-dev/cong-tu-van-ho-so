"use client";

import React from "react";
import { Check, X } from "lucide-react";
import { setRequestStatus } from "@/app/actions/requests";
import { Button } from "@/components/ui/button";
import type { RequestStatus } from "@/lib/quote";

// Nút Duyệt / Từ chối cho một yêu cầu. Gọi Server Action trên server; server đổi trạng thái
// trong database rồi tải lại bảng. Nút ứng với trạng thái hiện tại bị khóa.
export function RequestActions({ id, status }: { id: string; status: RequestStatus }) {
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  function update(next: RequestStatus) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await setRequestStatus(id, next);
        if (!result.ok) setError(result.error);
      } catch {
        setError("Không kết nối được tới máy chủ.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex justify-end gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={pending || status === "da_duyet"}
          onClick={() => update("da_duyet")}
        >
          <Check className="size-3.5" />
          Duyệt
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={pending || status === "tu_choi"}
          onClick={() => update("tu_choi")}
        >
          <X className="size-3.5" />
          Từ chối
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
