import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdmin } from "@/lib/admin-auth";
import { listConversations } from "@/lib/chat-store";
import { formatDateTime } from "@/lib/utils";

const LIMIT = 100;

// Read directly from Supabase on the server (lib/chat-store.ts); the browser only receives rendered HTML.
export default async function AdminConversationsPage() {
  await requireAdmin();
  const conversations = await listConversations(LIMIT);

  return (
    <>
      <AdminPageHeader
        title="Conversations"
        description={`Chat history between visitors and the homepage chatbot, newest first (up to ${LIMIT}).`}
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>First question</TableHead>
              <TableHead>Channel</TableHead>
              <TableHead>Messages</TableHead>
              <TableHead>Started</TableHead>
              <TableHead>Last message</TableHead>
              <TableHead className="w-8" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {conversations.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  No conversations yet.
                </TableCell>
              </TableRow>
            )}
            {conversations.map((conv) => {
              const href = `/admin/conversations/${conv.id}`;
              return (
                <TableRow key={conv.id} className="relative hover:bg-muted/50">
                  <TableCell className="max-w-80 font-medium">
                    {/* The link covers the whole row: clicking anywhere opens the conversation. */}
                    <Link href={href} className="block truncate after:absolute after:inset-0">
                      {conv.firstQuestion ?? <span className="text-muted-foreground">(no question yet)</span>}
                    </Link>
                  </TableCell>
                  <TableCell>{conv.channel}</TableCell>
                  <TableCell>{conv.messageCount}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(conv.startedAt)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {conv.lastMessageAt ? formatDateTime(conv.lastMessageAt) : "—"}
                  </TableCell>
                  <TableCell>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
