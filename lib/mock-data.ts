// Toàn bộ dữ liệu trong file này là dữ liệu giả (mock), viết cứng để dựng UI.
// Học viên sẽ thay thế bằng dữ liệu thật từ Supabase ở các tuần sau.


// Quốc gia, bậc học, gói dịch vụ và bảng giá là dữ liệu thật, nằm ở lib/quote.ts.
export { countries, servicePackages, type RequestStatus, type ServiceOption, type ServicePackage } from "@/lib/quote";

export type DocStatus = "chua_nop" | "dang_xu_ly" | "hop_le" | "can_nop_lai";

export interface School {
  id: string;
  name: string;
  country: string;
  minGpa: number;
  minIelts: number;
}

export const schools: School[] = [
  {
    id: "sch_01",
    name: "University of Toronto",
    country: "Canada",
    minGpa: 8.0,
    minIelts: 6.5,
  },
  {
    id: "sch_02",
    name: "RMIT University",
    country: "Úc",
    minGpa: 7.0,
    minIelts: 6.0,
  },
  {
    id: "sch_03",
    name: "University of Manchester",
    country: "Anh",
    minGpa: 7.5,
    minIelts: 6.5,
  },
  {
    id: "sch_04",
    name: "Arizona State University",
    country: "Mỹ",
    minGpa: 6.5,
    minIelts: 6.0,
  },
  {
    id: "sch_05",
    name: "Yonsei University",
    country: "Hàn Quốc",
    minGpa: 8.5,
    minIelts: 7.0,
  },
];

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
    docs: { transcript: "hop_le", ielts: "dang_xu_ly", identity: "can_nop_lai" },
    matchedSchools: 2,
    totalSchools: 5,
  },
  {
    id: "stu_502",
    studentName: "Vũ Thị Mai",
    email: "mai.vu@example.com",
    submittedAt: "2026-07-30",
    docs: { transcript: "hop_le", ielts: "hop_le", identity: "hop_le" },
    matchedSchools: 3,
    totalSchools: 5,
  },
  {
    id: "stu_503",
    studentName: "Hoàng Gia Bảo",
    email: "bao.hoang@example.com",
    submittedAt: "2026-08-02",
    docs: { transcript: "hop_le", ielts: "hop_le", identity: "dang_xu_ly" },
    matchedSchools: 1,
    totalSchools: 5,
  },
  {
    id: "stu_504",
    studentName: "Trịnh Thu Trang",
    email: "trang.trinh@example.com",
    submittedAt: "2026-08-04",
    docs: { transcript: "can_nop_lai", ielts: "hop_le", identity: "hop_le" },
    matchedSchools: 0,
    totalSchools: 5,
  },
  {
    id: "stu_505",
    studentName: "Bùi Anh Tuấn",
    email: "tuan.bui@example.com",
    submittedAt: "2026-08-05",
    docs: { transcript: "dang_xu_ly", ielts: "dang_xu_ly", identity: "dang_xu_ly" },
    matchedSchools: 0,
    totalSchools: 5,
  },
];

// Hồ sơ của học viên đang đăng nhập demo tại /portal
export const currentStudent = {
  name: "Nguyễn Minh Anh",
  email: "minhanh.nguyen@example.com",
  documents: {
    transcript: {
      status: "hop_le" as DocStatus,
      fileName: "bang-diem-minh-anh.pdf",
    },
    ielts: {
      status: "dang_xu_ly" as DocStatus,
      fileName: "ielts-certificate.jpg",
    },
    identity: {
      status: "can_nop_lai" as DocStatus,
      fileName: "cccd-mat-truoc.jpg",
      reason: "Ảnh mờ, không đọc rõ thông tin",
    },
  },
  extracted: {
    fullName: "Nguyễn Minh Anh",
    dateOfBirth: "12/05/2005",
    gpa: 8.2,
    ielts: 6.5,
  },
  matches: [
    { school: schools[0], passed: true },
    { school: schools[4], passed: false },
  ],
};
