// Documents a student submits at /portal: the 3 document types, the fields to extract from each,
// and the checks done IN CODE (the AI is never asked again): is everything submitted, was every field read,
// are the values valid and consistent. Gemini has one job: reading a file into JSON (lib/document-extract.ts).
//
// There is no `import "server-only"` here because both /portal (server) and the upload form (client) use this file.

export type DocStatus = "not_submitted" | "processing" | "valid" | "needs_resubmission";

export const docTypes = ["transcript", "ielts", "identity"] as const;
export type DocType = (typeof docTypes)[number];

export function isDocType(value: unknown): value is DocType {
  return typeof value === "string" && (docTypes as readonly string[]).includes(value);
}

/** Maximum size of one file (Vercel limits request bodies to about 4.5 MB). */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

export const docTypeMeta: Record<
  DocType,
  { title: string; noun: string; hint: string; accept: string; kind: "pdf" | "image" }
> = {
  transcript: {
    title: "Transcript (PDF)",
    noun: "transcript",
    hint: "PDF, up to 4 MB",
    accept: "application/pdf,.pdf",
    kind: "pdf",
  },
  ielts: {
    title: "IELTS certificate (photo)",
    noun: "IELTS certificate",
    hint: "JPG or PNG",
    accept: "image/jpeg,image/png,image/webp",
    kind: "image",
  },
  identity: {
    title: "National ID or passport (photo)",
    noun: "national ID or passport",
    hint: "JPG or PNG",
    accept: "image/jpeg,image/png,image/webp",
    kind: "image",
  },
};

// ---- Fields extracted from each document type ----
// A field Gemini could not read is null. Dates are always YYYY-MM-DD.

export interface TranscriptData {
  isExpectedDocument: boolean | null;
  fullName: string | null;
  dateOfBirth: string | null;
  gpa: number | null;
  /** Grading scale printed on the transcript (usually 10). */
  gpaScale: number | null;
}

export interface IeltsData {
  isExpectedDocument: boolean | null;
  fullName: string | null;
  listening: number | null;
  reading: number | null;
  writing: number | null;
  speaking: number | null;
  overall: number | null;
  testDate: string | null;
}

export interface IdentityData {
  isExpectedDocument: boolean | null;
  fullName: string | null;
  dateOfBirth: string | null;
  documentNumber: string | null;
}

export interface DocDataMap {
  transcript: TranscriptData;
  ielts: IeltsData;
  identity: IdentityData;
}

export interface StoredDocument<T extends DocType = DocType> {
  fileName: string;
  uploadedAt: string;
  data: DocDataMap[T];
}

/** Documents submitted for one profile; a type that was not submitted has no key. */
export type DocumentSet = { [T in DocType]?: StoredDocument<T> };

type FieldKind = "name" | "date" | "score" | "band" | "idNumber";

/** Fields to extract, in display order. Used for both checking and display. */
export const docFields: { [T in DocType]: { key: Exclude<keyof DocDataMap[T], "isExpectedDocument" | "gpaScale">; label: string; kind: FieldKind }[] } = {
  transcript: [
    { key: "fullName", label: "Full name", kind: "name" },
    { key: "dateOfBirth", label: "Date of birth", kind: "date" },
    { key: "gpa", label: "Overall GPA", kind: "score" },
  ],
  ielts: [
    { key: "fullName", label: "Name on certificate", kind: "name" },
    { key: "listening", label: "Listening", kind: "band" },
    { key: "reading", label: "Reading", kind: "band" },
    { key: "writing", label: "Writing", kind: "band" },
    { key: "speaking", label: "Speaking", kind: "band" },
    { key: "overall", label: "Overall", kind: "band" },
    { key: "testDate", label: "Test date", kind: "date" },
  ],
  identity: [
    { key: "fullName", label: "Full name", kind: "name" },
    { key: "dateOfBirth", label: "Date of birth", kind: "date" },
    { key: "documentNumber", label: "Document number", kind: "idNumber" },
  ],
};

// ---- Data clean-up (for Gemini results and when reading back from the database) ----

function str(value: unknown, max = 100): string | null {
  if (typeof value !== "string") return null;
  const s = value.replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
}

function num(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value.replace(",", ".")) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function bool(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

/** Keeps only the defined fields; a value of the wrong type becomes null. */
export function parseDocData<T extends DocType>(type: T, raw: unknown): DocDataMap[T] {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const base = { isExpectedDocument: bool(r.isExpectedDocument), fullName: str(r.fullName) };
  const data: DocDataMap[DocType] =
    type === "transcript"
      ? { ...base, dateOfBirth: str(r.dateOfBirth, 10), gpa: num(r.gpa), gpaScale: num(r.gpaScale) }
      : type === "ielts"
        ? {
            ...base,
            listening: num(r.listening),
            reading: num(r.reading),
            writing: num(r.writing),
            speaking: num(r.speaking),
            overall: num(r.overall),
            testDate: str(r.testDate, 10),
          }
        : {
            ...base,
            dateOfBirth: str(r.dateOfBirth, 10),
            documentNumber: str(r.documentNumber, 20)?.replace(/[\s.-]/g, "").toUpperCase() ?? null,
          };
  return data as DocDataMap[T];
}

// ---- Checks done in code ----

export interface DocCheck {
  type: DocType;
  status: Exclude<DocStatus, "processing">;
  fileName: string | null;
  /** Reasons to resubmit, ready to show to the student. Empty if valid or not submitted. */
  problems: string[];
}

export interface ProfileCheck {
  docs: Record<DocType, DocCheck>;
  missing: DocType[];
  needResubmit: DocType[];
  complete: boolean;
}

function parseDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  // Rejects dates that do not exist, such as 2005-02-30.
  return date.getUTCMonth() === +m[2] - 1 && date.getUTCDate() === +m[3] ? date : null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 2005-03-14 -> "14 Mar 2005" (spelled-out month, so day and month cannot be confused). */
export function formatDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const month = m && MONTHS[+m[2] - 1];
  return m && month ? `${+m[3]} ${month} ${m[1]}` : value;
}

export function formatScore(value: number): string {
  return Number.isInteger(value * 10) ? value.toFixed(1) : String(value);
}

/** IELTS overall = average of the 4 skills, rounded to the nearest 0.5 (.25 goes up to .5, .75 up to the next whole band). */
export function ieltsOverall(bands: number[]): number {
  return Math.round((bands.reduce((a, b) => a + b, 0) / bands.length) * 2) / 2;
}

/** Compares names ignoring diacritics, case and word order (IELTS certificates usually print names without diacritics). */
function nameKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toUpperCase()
    .replace(/[^A-Z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(" ");
}

// Vietnamese ID formats: old ID card (CMND) 9 digits, citizen ID (CCCD) 12 digits, passport 1 letter + 7-8 digits.
const ID_NUMBER = /^(\d{9}|\d{12}|[A-Z]\d{7,8})$/;

/** Returns why a value that was read is invalid, or null if it is fine. */
function checkValue(kind: FieldKind, label: string, value: string | number, today: Date): string | null {
  switch (kind) {
    case "name":
      return /\p{L}/u.test(String(value)) ? null : `${label} "${value}" is not a person's name.`;
    case "date": {
      const date = parseDate(String(value));
      if (!date || date.getUTCFullYear() < 1900) return `${label} "${value}" is not a valid date.`;
      if (date > today) return `${label} ${formatDate(String(value))} is in the future, so it may have been misread.`;
      return null;
    }
    case "score":
      return typeof value === "number" && value >= 0 && value <= 10 ? null : `${label} ${value} is outside the 10-point scale.`;
    case "band":
      return typeof value === "number" && value >= 0 && value <= 9 && Number.isInteger(value * 2)
        ? null
        : `${label} score ${value} is not a valid IELTS band (0 to 9, in steps of 0.5).`;
    case "idNumber":
      return ID_NUMBER.test(String(value))
        ? null
        : `${label} "${value}" has an invalid format (ID card: 9 or 12 digits, passport: 1 letter and 7 to 8 digits).`;
  }
}

function checkDocument<T extends DocType>(type: T, doc: StoredDocument<T>, today: Date): string[] {
  const meta = docTypeMeta[type];
  if (doc.data.isExpectedDocument === false) {
    return [`This file does not appear to be the expected ${meta.noun}. Please check that you chose the right file.`];
  }

  const data = doc.data as unknown as Record<string, string | number | null>;
  const problems: string[] = [];
  const unread: string[] = [];
  for (const field of docFields[type]) {
    const value = data[field.key as string];
    if (value === null || value === undefined) unread.push(field.label.toLowerCase());
    else {
      const problem = checkValue(field.kind, field.label, value, today);
      if (problem) problems.push(problem);
    }
  }
  if (unread.length) {
    const cause =
      meta.kind === "pdf"
        ? "The file may be blurry, missing pages or poorly scanned."
        : "The photo may be blurry, have glare or be cropped. Please retake it clearly with all 4 corners visible.";
    problems.unshift(`Could not read: ${unread.join(", ")}. ${cause}`);
  }

  if (type === "transcript") {
    const { gpaScale } = doc.data as TranscriptData;
    if (gpaScale !== null && gpaScale !== 10) {
      problems.push(`This transcript uses a ${gpaScale}-point scale. A transcript on a 10-point scale is required.`);
    }
  }

  if (type === "ielts") {
    const d = doc.data as IeltsData;
    const bands = [d.listening, d.reading, d.writing, d.speaking];
    if (problems.length === 0 && bands.every((b) => b !== null) && d.overall !== null) {
      const expected = ieltsOverall(bands as number[]);
      if (expected !== d.overall) {
        problems.push(
          `The overall score ${formatScore(d.overall)} does not match the 4 skills (calculated: ${formatScore(expected)}). The digits may be unclear, so please take a sharper photo.`,
        );
      }
    }
    const testDate = d.testDate ? parseDate(d.testDate) : null;
    if (testDate && testDate <= today) {
      const expires = new Date(testDate);
      expires.setUTCFullYear(expires.getUTCFullYear() + 2);
      if (expires < today) {
        problems.push(`The test date ${formatDate(d.testDate!)} is more than 2 years ago, so this certificate has expired. A newer one is required.`);
      }
    }
  }

  return problems;
}

/**
 * Checks the whole profile: which documents are missing, which must be resubmitted and why.
 * The name and date of birth on the transcript and IELTS certificate are compared with the ID or passport
 * (only when the ID or passport is itself valid, since it is the reference document).
 */
export function checkProfile(docs: DocumentSet, today = new Date()): ProfileCheck {
  const result = {} as Record<DocType, DocCheck>;
  for (const type of docTypes) {
    const doc = docs[type];
    result[type] = doc
      ? { type, status: "valid", fileName: doc.fileName, problems: checkDocument(type, doc as StoredDocument<typeof type>, today) }
      : { type, status: "not_submitted", fileName: null, problems: [] };
  }

  const identity = docs.identity?.data;
  if (identity && result.identity.problems.length === 0) {
    const compare = (type: "transcript" | "ielts", name: string | null, dob: string | null) => {
      if (!docs[type] || docs[type]!.data.isExpectedDocument === false) return;
      const noun = docTypeMeta[type].noun;
      if (name && identity.fullName && nameKey(name) !== nameKey(identity.fullName)) {
        result[type].problems.push(
          `The name on the ${noun} (${name}) differs from the ID or passport (${identity.fullName}). Please check that you did not upload another person's document.`,
        );
      }
      if (dob && identity.dateOfBirth && dob !== identity.dateOfBirth) {
        result[type].problems.push(
          `The date of birth on the ${noun} (${formatDate(dob)}) differs from the ID or passport (${formatDate(identity.dateOfBirth)}).`,
        );
      }
    };
    if (docs.transcript) compare("transcript", docs.transcript.data.fullName, docs.transcript.data.dateOfBirth);
    if (docs.ielts) compare("ielts", docs.ielts.data.fullName, null);
  }

  for (const type of docTypes) {
    if (result[type].problems.length) result[type].status = "needs_resubmission";
  }
  const missing = docTypes.filter((t) => result[t].status === "not_submitted");
  const needResubmit = docTypes.filter((t) => result[t].status === "needs_resubmission");
  return { docs: result, missing, needResubmit, complete: !missing.length && !needResubmit.length };
}
