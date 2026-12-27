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

// Read directly from Supabase on the server (lib/request-store.ts); the browser only receives rendered HTML.
export default async function AdminRequestsPage() {
  await requireAdmin();
  const requests = await listRequests(LIMIT);
  const waiting = requests.filter((r) => r.status === "pending").length;

  return (
    <>
      <AdminPageHeader
        title="Requests"
        description={`Quote requests from the homepage, newest first (up to ${LIMIT}). Pending: ${waiting}.`}
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Country · Degree</TableHead>
              <TableHead>Package</TableHead>
              <TableHead>Quote</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Time</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No quote requests yet.
                </TableCell>
              </TableRow>
            )}
            {requests.map((req) => (
              <TableRow key={req.id}>
                <TableCell>
                  <div className="font-medium">{req.fullName ?? "No name"}</div>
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
