import { cn } from "@/lib/utils";
import type { DocStatus } from "@/lib/mock-data";
import type { RequestStatus } from "@/lib/quote";
import { CheckCircle2, CircleDashed, Loader2, TriangleAlert } from "lucide-react";

type Tone = "gray" | "yellow" | "green" | "red";

const toneClasses: Record<Tone, string> = {
  gray: "bg-gray-100 text-gray-600 ring-gray-200",
  yellow: "bg-yellow-100 text-yellow-700 ring-yellow-200",
  green: "bg-green-100 text-green-700 ring-green-200",
  red: "bg-red-100 text-red-700 ring-red-200",
};

const dotToneClasses: Record<Tone, string> = {
  gray: "bg-gray-400",
  yellow: "bg-yellow-500",
  green: "bg-green-500",
  red: "bg-red-500",
};

export function StatusBadge({
  tone,
  label,
  icon,
  className,
}: {
  tone: Tone;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        toneClasses[tone],
        className,
      )}
    >
      {icon}
      {label}
    </span>
  );
}

export function StatusDot({ tone, className }: { tone: Tone; className?: string }) {
  return <span className={cn("inline-block size-2.5 rounded-full", dotToneClasses[tone], className)} />;
}

export const docStatusMeta: Record<
  DocStatus,
  { label: string; tone: Tone; icon: React.ReactNode }
> = {
  not_submitted: { label: "Not submitted", tone: "gray", icon: <CircleDashed className="size-3.5" /> },
  processing: { label: "Processing", tone: "yellow", icon: <Loader2 className="size-3.5 animate-spin" /> },
  valid: { label: "Valid", tone: "green", icon: <CheckCircle2 className="size-3.5" /> },
  needs_resubmission: { label: "Needs resubmission", tone: "red", icon: <TriangleAlert className="size-3.5" /> },
};

export const requestStatusMeta: Record<RequestStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "yellow" },
  approved: { label: "Approved", tone: "green" },
  rejected: { label: "Rejected", tone: "gray" },
};

export function DocStatusBadge({ status, className }: { status: DocStatus; className?: string }) {
  const meta = docStatusMeta[status];
  return (
    <StatusBadge
      tone={meta.tone}
      label={meta.label}
      icon={meta.icon}
      className={className}
    />
  );
}

export function RequestStatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  const meta = requestStatusMeta[status];
  return (
    <StatusBadge
      tone={meta.tone}
      label={meta.label}
      className={className}
    />
  );
}
