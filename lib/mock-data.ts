// Hard-coded sample data used to build the UI, to be replaced with real data from Supabase.
// Countries, degree levels, packages and prices are real data and live in lib/quote.ts.
export { countries, servicePackages, type RequestStatus, type ServiceOption, type ServicePackage } from "@/lib/quote";

// Document statuses are real data and live in lib/documents.ts.
export type { DocStatus } from "@/lib/documents";
import type { DocStatus } from "@/lib/documents";

// Shape of the `schools` table in Supabase (read in lib/school-store.ts).
export interface School {
  id: string;
  name: string;
  country: string;
  minGpa: number;
  minIelts: number;
}

export interface StudentProfile {
  id: string;
  studentName: string;
  email: string;
  submittedAt: string;
  docs: {
    transcript: DocStatus;
    ielts: DocStatus;
    identity: DocStatus;
  };
  matchedSchools: number;
  totalSchools: number;
}

export const studentProfiles: StudentProfile[] = [
  {
    id: "stu_501",
    studentName: "Nguyễn Minh Anh",
    email: "minhanh.nguyen@example.com",
    submittedAt: "2026-08-01",
    docs: { transcript: "valid", ielts: "processing", identity: "needs_resubmission" },
    matchedSchools: 2,
    totalSchools: 5,
  },
  {
    id: "stu_502",
    studentName: "Vũ Thị Mai",
    email: "mai.vu@example.com",
    submittedAt: "2026-07-30",
    docs: { transcript: "valid", ielts: "valid", identity: "valid" },
    matchedSchools: 3,
    totalSchools: 5,
  },
  {
    id: "stu_503",
    studentName: "Hoàng Gia Bảo",
    email: "bao.hoang@example.com",
    submittedAt: "2026-08-02",
    docs: { transcript: "valid", ielts: "valid", identity: "processing" },
    matchedSchools: 1,
    totalSchools: 5,
  },
  {
    id: "stu_504",
    studentName: "Trịnh Thu Trang",
    email: "trang.trinh@example.com",
    submittedAt: "2026-08-04",
    docs: { transcript: "needs_resubmission", ielts: "valid", identity: "valid" },
    matchedSchools: 0,
    totalSchools: 5,
  },
  {
    id: "stu_505",
    studentName: "Bùi Anh Tuấn",
    email: "tuan.bui@example.com",
    submittedAt: "2026-08-05",
    docs: { transcript: "processing", ielts: "processing", identity: "processing" },
    matchedSchools: 0,
    totalSchools: 5,
  },
];
