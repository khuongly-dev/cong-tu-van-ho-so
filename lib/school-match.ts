import type { School } from "@/lib/mock-data";

// Compares the student's scores with each school's minimum scores: ONLY plain number comparison, no AI,
// so the same data always gives the same result and anyone can check it by hand.
// /portal only calls this once all 3 documents are submitted and valid (checkProfile(...).complete).

export interface CriterionResult {
  label: string;
  studentScore: number;
  required: number;
  passed: boolean;
}

export interface SchoolMatchResult {
  school: School;
  /** Passed only when ALL criteria pass. */
  passed: boolean;
  criteria: CriterionResult[];
}

/** Compares hundredths of a point (integers) to avoid floating-point errors, for example 7.0 vs 6.999999. */
function atLeast(score: number, required: number): boolean {
  return Math.round(score * 100) >= Math.round(required * 100);
}

export function matchSchools(student: { gpa: number; ielts: number }, schools: School[]): SchoolMatchResult[] {
  return schools.map((school) => {
    const criteria: CriterionResult[] = [
      {
        label: "GPA",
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
