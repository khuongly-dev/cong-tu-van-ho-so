"use client";

import React from "react";
import { Check, X } from "lucide-react";
import { setRequestStatus } from "@/app/actions/requests";
import { Button } from "@/components/ui/button";
import type { RequestStatus } from "@/lib/quote";

// Approve / Reject buttons for one request. They call a Server Action; the server changes the status
// in the database and reloads the table. The button matching the current status is disabled.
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
        setError("Could not reach the server.");
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex justify-end gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={pending || status === "approved"}
          onClick={() => update("approved")}
        >
          <Check className="size-3.5" />
          Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={pending || status === "rejected"}
          onClick={() => update("rejected")}
        >
          <X className="size-3.5" />
          Reject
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
