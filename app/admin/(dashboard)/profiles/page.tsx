import { AdminPageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { StatusDot, docStatusMeta } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdmin } from "@/lib/admin-auth";
import { studentProfiles } from "@/lib/mock-data";

const docLabels = [
  { key: "transcript", label: "Transcript" },
  { key: "ielts", label: "IELTS" },
  { key: "identity", label: "ID/Passport" },
] as const;

export default async function AdminProfilesPage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeader
        title="Student profiles"
        description="Document status and school requirement results for each student."
      />

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student name</TableHead>
              <TableHead>Status of 3 documents</TableHead>
              <TableHead>Schools passed</TableHead>
              <TableHead>Submitted</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {studentProfiles.map((profile) => (
              <TableRow key={profile.id}>
                <TableCell className="font-medium">{profile.studentName}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {docLabels.map(({ key, label }) => {
                      const status = profile.docs[key];
                      return (
                        <span
                          key={key}
                          title={`${label}: ${docStatusMeta[status].label}`}
                          className="flex items-center gap-1.5"
                        >
                          <StatusDot tone={docStatusMeta[status].tone} />
                        </span>
                      );
                    })}
                  </div>
                </TableCell>
                <TableCell>
                  {profile.matchedSchools}/{profile.totalSchools} schools
                </TableCell>
                <TableCell className="text-muted-foreground">{profile.submittedAt}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
