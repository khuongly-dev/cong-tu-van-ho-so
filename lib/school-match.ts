import type { School } from "@/lib/mock-data";

// Đối chiếu điểm học viên với điểm chuẩn từng trường: CHỈ dùng phép so sánh số, không hỏi AI,
// để kết quả luôn giống nhau với cùng dữ liệu và ai cũng kiểm tra lại được bằng tay.
// Trang /portal chỉ gọi hàm này khi hồ sơ đã đủ 3 giấy tờ và đều hợp lệ (checkProfile(...).complete).

export interface CriterionResult {
  label: string;
  studentScore: number;
  required: number;
  passed: boolean;
}

export interface SchoolMatchResult {
  school: School;
  /** Đạt khi đạt TẤT CẢ tiêu chí. */
  passed: boolean;
  criteria: CriterionResult[];
}

/** So sánh theo phần trăm điểm (số nguyên) để tránh sai số dấu phẩy động, ví dụ 7.0 với 6.999999. */
function atLeast(score: number, required: number): boolean {
  return Math.round(score * 100) >= Math.round(required * 100);
}

export function matchSchools(student: { gpa: number; ielts: number }, schools: School[]): SchoolMatchResult[] {
  return schools.map((school) => {
    const criteria: CriterionResult[] = [
      {
        label: "Điểm học tập",
        studentScore: student.gpa,
        required: school.minGpa,
        passed: atLeast(student.gpa, school.minGpa),
      },
      {
        label: "IELTS",
        studentScore: student.ielts,
        required: school.minIelts,
        passed: atLeast(student.ielts, school.minIelts),
      },
    ];
    return { school, passed: criteria.every((c) => c.passed), criteria };
  });
}
