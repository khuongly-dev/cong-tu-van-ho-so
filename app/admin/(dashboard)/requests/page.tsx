import { AdminPageHeader } from "@/components/admin/page-header";
import { RequestActions } from "@/components/admin/request-actions";
import { Card } from "@/components/ui/card";
import { RequestStatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdmin } from "@/lib/admin-auth";
import { degreeLevels, formatVnd, servicePackages } from "@/lib/quote";
import { listRequests } from "@/lib/request-store";
import { formatDateTime } from "@/lib/utils";

const LIMIT = 200;

function packageLabel(id: string) {
  return servicePackages.find((p) => p.id === id)?.name ?? id;
}

function degreeLabel(value: string) {
  return degreeLevels.find((l) => l.value === value)?.label ?? value;
}

// Đọc trực tiếp từ Supabase trên server (lib/request-store.ts); trình duyệt chỉ nhận HTML đã render.
export default async function AdminRequestsPage() {
  await requireAdmin();
  const requests = await listRequests(LIMIT);
  const waiting = requests.filter((r) => r.status === "cho_duyet").length;

  return (
    <>
      <AdminPageHeader
        title="Yêu cầu"
        description={`Yêu cầu báo giá gửi từ trang chủ, mới nhất ở trên (tối đa ${LIMIT}). Đang chờ duyệt: ${waiting}.`}
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Khách hàng</TableHead>
              <TableHead>Quốc gia · Bậc học</TableHead>
              <TableHead>Gói dịch vụ</TableHead>
              <TableHead>Báo giá</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Thời gian</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  Chưa có yêu cầu báo giá nào.
                </TableCell>
              </TableRow>
            )}
            {requests.map((req) => (
              <TableRow key={req.id}>
                <TableCell>
                  <div className="font-medium">{req.fullName ?? "Chưa có tên"}</div>
                  <div className="text-xs text-muted-foreground">{req.email}</div>
                  <div className="text-xs text-muted-foreground">{req.phone}</div>
                </TableCell>
                <TableCell>
                  {req.country} · {degreeLabel(req.degreeLevel)}
                </TableCell>
                <TableCell>{packageLabel(req.package)}</TableCell>
                <TableCell>{formatVnd(req.quote)}</TableCell>
                <TableCell>
                  <RequestStatusBadge status={req.status} />
                </TableCell>
                <TableCell className="text-muted-foreground">{formatDateTime(req.createdAt)}</TableCell>
                <TableCell>
                  <RequestActions id={req.id} status={req.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
