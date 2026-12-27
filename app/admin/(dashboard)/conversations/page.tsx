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

// Đọc trực tiếp từ Supabase trên server (lib/chat-store.ts); trình duyệt chỉ nhận HTML đã render.
export default async function AdminConversationsPage() {
  await requireAdmin();
  const conversations = await listConversations(LIMIT);

  return (
    <>
      <AdminPageHeader
        title="Hội thoại"
        description={`Lịch sử hội thoại của khách với chatbot hỏi đáp trên trang chủ, mới nhất ở trên (tối đa ${LIMIT} cuộc).`}
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Câu hỏi đầu tiên</TableHead>
              <TableHead>Kênh</TableHead>
              <TableHead>Số tin nhắn</TableHead>
              <TableHead>Bắt đầu</TableHead>
              <TableHead>Tin nhắn cuối</TableHead>
              <TableHead className="w-8" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {conversations.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  Chưa có cuộc trò chuyện nào.
                </TableCell>
              </TableRow>
            )}
            {conversations.map((conv) => {
              const href = `/admin/conversations/${conv.id}`;
              return (
                <TableRow key={conv.id} className="relative hover:bg-muted/50">
                  <TableCell className="max-w-80 font-medium">
                    {/* Link phủ cả hàng: bấm vào đâu trong hàng cũng mở cuộc trò chuyện. */}
                    <Link href={href} className="block truncate after:absolute after:inset-0">
                      {conv.firstQuestion ?? <span className="text-muted-foreground">(chưa có câu hỏi)</span>}
                    </Link>
                  </TableCell>
                  <TableCell>{conv.channel}</TableCell>
                  <TableCell>{conv.messageCount} tin nhắn</TableCell>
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
