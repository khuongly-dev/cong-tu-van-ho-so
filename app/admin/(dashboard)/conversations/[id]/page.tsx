import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireAdmin } from "@/lib/admin-auth";
import { getConversationDetail } from "@/lib/chat-store";
import { cn, formatDateTime, formatTime } from "@/lib/utils";

export default async function AdminConversationDetailPage(
  props: PageProps<"/admin/conversations/[id]">,
) {
  await requireAdmin();
  const { id } = await props.params;
  const detail = await getConversationDetail(id);
  if (!detail) notFound();

  const { summary, messages } = detail;

  return (
    <>
      <AdminPageHeader
        title="Conversation details"
        description={`${summary.channel} · ${summary.messageCount} messages · started ${formatDateTime(summary.startedAt)}`}
        action={
          <Link href="/admin/conversations" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft />
            All conversations
          </Link>
        }
      />

      <Card className="mx-auto max-w-3xl gap-0 p-4 sm:p-6">
        <p className="pb-4 text-xs text-muted-foreground">
          Conversation ID: <span className="font-mono">{summary.id}</span>
        </p>

        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">This conversation has no messages yet.</p>
        ) : (
          <ol className="space-y-4">
            {messages.map((m, i) => (
              <li
                key={i}
                className={cn("flex flex-col gap-1", m.from === "user" ? "items-end" : "items-start")}
              >
                <span className="px-1 text-xs text-muted-foreground">
                  {m.from === "user" ? "Visitor" : "Chatbot"} · {formatTime(m.createdAt)}
                </span>
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm",
                    m.from === "user"
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-bl-sm bg-muted text-foreground",
                  )}
                >
                  {m.text}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}
