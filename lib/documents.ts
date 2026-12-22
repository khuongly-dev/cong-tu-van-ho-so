// Giấy tờ học viên nộp ở /portal: 3 loại giấy tờ, thông tin cần trích từ mỗi loại,
// và bước KIỂM TRA BẰNG CODE (không hỏi lại AI): đã nộp đủ chưa, đọc được đủ thông tin chưa,
// thông tin có hợp lệ và khớp nhau không. Gemini chỉ làm một việc: đọc file ra JSON (lib/document-extract.ts).
//
// File này không có `import "server-only"` vì cả trang /portal (server) lẫn form upload (client) đều dùng.

export type DocStatus = "chua_nop" | "dang_xu_ly" | "hop_le" | "can_nop_lai";

export const docTypes = ["transcript", "ielts", "identity"] as const;
export type DocType = (typeof docTypes)[number];

export function isDocType(value: unknown): value is DocType {
  return typeof value === "string" && (docTypes as readonly string[]).includes(value);
}

/** Dung lượng tối đa một file (Vercel giới hạn body request ~4,5 MB). */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

export const docTypeMeta: Record<
  DocType,
  { title: string; noun: string; hint: string; accept: string; kind: "pdf" | "image" }
> = {
  transcript: {
    title: "Bảng điểm (PDF)",
    noun: "bảng điểm",
    hint: "Chấp nhận PDF, tối đa 4 MB",
    accept: "application/pdf,.pdf",
    kind: "pdf",
  },
  ielts: {
    title: "Ảnh chứng chỉ IELTS",
    noun: "chứng chỉ IELTS",
    hint: "Chấp nhận JPG, PNG",
    accept: "image/jpeg,image/png,image/webp",
    kind: "image",
  },
  identity: {
    title: "Ảnh CMND/CCCD hoặc hộ chiếu",
    noun: "CMND/CCCD hoặc hộ chiếu",
    hint: "Chấp nhận JPG, PNG",
    accept: "image/jpeg,image/png,image/webp",
    kind: "image",
  },
};

// ---- Thông tin trích ra từ mỗi loại giấy tờ ----
// Trường nào Gemini không đọc được thì là null. Ngày luôn ở dạng YYYY-MM-DD.

export interface TranscriptData {
  isExpectedDocument: boolean | null;
  fullName: string | null;
  dateOfBirth: string | null;
  gpa: number | null;
  /** Thang điểm in trên bảng điểm (thường là 10). */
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

/** Giấy tờ đã nộp của một hồ sơ; loại nào chưa nộp thì không có key. */
export type DocumentSet = { [T in DocType]?: StoredDocument<T> };

type FieldKind = "name" | "date" | "score" | "band" | "idNumber";

/** Các thông tin cần trích, theo thứ tự hiển thị. Dùng cho cả kiểm tra lẫn hiển thị. */
export const docFields: { [T in DocType]: { key: Exclude<keyof DocDataMap[T], "isExpectedDocument" | "gpaScale">; label: string; kind: FieldKind }[] } = {
  transcript: [
    { key: "fullName", label: "Họ tên", kind: "name" },
    { key: "dateOfBirth", label: "Ngày sinh", kind: "date" },
    { key: "gpa", label: "Điểm học tập tổng kết", kind: "score" },
  ],
  ielts: [
    { key: "fullName", label: "Họ tên trên chứng chỉ", kind: "name" },
    { key: "listening", label: "Nghe", kind: "band" },
    { key: "reading", label: "Đọc", kind: "band" },
    { key: "writing", label: "Viết", kind: "band" },
    { key: "speaking", label: "Nói", kind: "band" },
    { key: "overall", label: "Điểm tổng", kind: "band" },
    { key: "testDate", label: "Ngày thi", kind: "date" },
  ],
  identity: [
    { key: "fullName", label: "Họ tên", kind: "name" },
    { key: "dateOfBirth", label: "Ngày sinh", kind: "date" },
    { key: "documentNumber", label: "Số giấy tờ", kind: "idNumber" },
  ],
};

// ---- Làm sạch dữ liệu (dùng cho kết quả Gemini và khi đọc lại từ database) ----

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

/** Chỉ giữ đúng các trường đã định nghĩa, sai kiểu thì thành null. */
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

// ---- Kiểm tra bằng code ----

export interface DocCheck {
  type: DocType;
  status: Exclude<DocStatus, "dang_xu_ly">;
  fileName: string | null;
  /** Lý do cần nộp lại, viết sẵn để hiển thị cho học viên. Rỗng nếu hợp lệ hoặc chưa nộp. */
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
  // Loại các ngày không tồn tại như 2005-02-30.
  return date.getUTCMonth() === +m[2] - 1 && date.getUTCDate() === +m[3] ? date : null;
}

export function formatDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : value;
}

export function formatScore(value: number): string {
  return Number.isInteger(value * 10) ? value.toFixed(1) : String(value);
}

/** Điểm IELTS tổng = trung bình 4 kỹ năng, làm tròn tới 0.5 gần nhất (.25 lên .5, .75 lên số nguyên). */
export function ieltsOverall(bands: number[]): number {
  return Math.round((bands.reduce((a, b) => a + b, 0) / bands.length) * 2) / 2;
}

/** So tên không phân biệt dấu, hoa thường, thứ tự họ/tên (chứng chỉ IELTS thường in không dấu). */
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

const ID_NUMBER = /^(\d{9}|\d{12}|[A-Z]\d{7,8})$/; // CMND 9 số, CCCD 12 số, hộ chiếu 1 chữ + 7-8 số

/** Trả về lý do không hợp lệ của một giá trị đã đọc được, hoặc null nếu ổn. */
function checkValue(kind: FieldKind, label: string, value: string | number, today: Date): string | null {
  switch (kind) {
    case "name":
      return /\p{L}/u.test(String(value)) ? null : `${label} "${value}" không phải tên người.`;
    case "date": {
      const date = parseDate(String(value));
      if (!date || date.getUTCFullYear() < 1900) return `${label} "${value}" không phải ngày hợp lệ.`;
      if (date > today) return `${label} ${formatDate(String(value))} nằm trong tương lai, có thể đọc sai.`;
      return null;
    }
    case "score":
      return typeof value === "number" && value >= 0 && value <= 10 ? null : `${label} ${value} nằm ngoài thang 10.`;
    case "band":
      return typeof value === "number" && value >= 0 && value <= 9 && Number.isInteger(value * 2)
        ? null
        : `Điểm ${label} ${value} không phải điểm IELTS hợp lệ (0 đến 9, bước 0.5).`;
    case "idNumber":
      return ID_NUMBER.test(String(value))
        ? null
        : `${label} "${value}" không đúng định dạng (CMND 9 số, CCCD 12 số, hộ chiếu 1 chữ cái và 7 đến 8 số).`;
  }
}

function checkDocument<T extends DocType>(type: T, doc: StoredDocument<T>, today: Date): string[] {
  const meta = docTypeMeta[type];
  if (doc.data.isExpectedDocument === false) {
    return [`File này không phải ${meta.noun}. Bạn kiểm tra lại đã chọn đúng file chưa nhé.`];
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
        ? "File có thể bị mờ, thiếu trang hoặc không phải bản quét rõ nét."
        : "Ảnh có thể bị mờ, lóa sáng hoặc bị cắt mất góc, bạn chụp lại rõ nét và đủ 4 góc nhé.";
    problems.unshift(`Không đọc được ${unread.join(", ")}. ${cause}`);
  }

  if (type === "transcript") {
    const { gpaScale } = doc.data as TranscriptData;
    if (gpaScale !== null && gpaScale !== 10) {
      problems.push(`Bảng điểm đang dùng thang ${gpaScale}, cần bảng điểm thang 10.`);
    }
  }

  if (type === "ielts") {
    const d = doc.data as IeltsData;
    const bands = [d.listening, d.reading, d.writing, d.speaking];
    if (problems.length === 0 && bands.every((b) => b !== null) && d.overall !== null) {
      const expected = ieltsOverall(bands as number[]);
      if (expected !== d.overall) {
        problems.push(
          `Điểm tổng ${formatScore(d.overall)} không khớp với 4 kỹ năng (tính ra ${formatScore(expected)}), có thể ảnh chưa rõ số. Bạn chụp lại rõ hơn nhé.`,
        );
      }
    }
    const testDate = d.testDate ? parseDate(d.testDate) : null;
    if (testDate && testDate <= today) {
      const expires = new Date(testDate);
      expires.setUTCFullYear(expires.getUTCFullYear() + 2);
      if (expires < today) {
        problems.push(`Chứng chỉ thi ngày ${formatDate(d.testDate!)} đã quá 2 năm nên hết hiệu lực, cần chứng chỉ mới hơn.`);
      }
    }
  }

  return problems;
}

/**
 * Kiểm tra toàn bộ hồ sơ: loại nào chưa nộp, loại nào cần nộp lại và vì sao.
 * Họ tên và ngày sinh trên bảng điểm, chứng chỉ IELTS được đối chiếu với CMND/hộ chiếu
 * (chỉ khi CMND/hộ chiếu đã hợp lệ, vì đó là giấy tờ gốc để so).
 */
export function checkProfile(docs: DocumentSet, today = new Date()): ProfileCheck {
  const result = {} as Record<DocType, DocCheck>;
  for (const type of docTypes) {
    const doc = docs[type];
    result[type] = doc
      ? { type, status: "hop_le", fileName: doc.fileName, problems: checkDocument(type, doc as StoredDocument<typeof type>, today) }
      : { type, status: "chua_nop", fileName: null, problems: [] };
  }

  const identity = docs.identity?.data;
  if (identity && result.identity.problems.length === 0) {
    const compare = (type: "transcript" | "ielts", name: string | null, dob: string | null) => {
      if (!docs[type] || docs[type]!.data.isExpectedDocument === false) return;
      const noun = docTypeMeta[type].noun;
      if (name && identity.fullName && nameKey(name) !== nameKey(identity.fullName)) {
        result[type].problems.push(
          `Họ tên trên ${noun} (${name}) khác với CMND/hộ chiếu (${identity.fullName}). Bạn kiểm tra lại có nộp nhầm giấy tờ của người khác không nhé.`,
        );
      }
      if (dob && identity.dateOfBirth && dob !== identity.dateOfBirth) {
        result[type].problems.push(
          `Ngày sinh trên ${noun} (${formatDate(dob)}) khác với CMND/hộ chiếu (${formatDate(identity.dateOfBirth)}).`,
        );
      }
    };
    if (docs.transcript) compare("transcript", docs.transcript.data.fullName, docs.transcript.data.dateOfBirth);
    if (docs.ielts) compare("ielts", docs.ielts.data.fullName, null);
  }

  for (const type of docTypes) {
    if (result[type].problems.length) result[type].status = "can_nop_lai";
  }
  const missing = docTypes.filter((t) => result[t].status === "chua_nop");
  const needResubmit = docTypes.filter((t) => result[t].status === "can_nop_lai");
  return { docs: result, missing, needResubmit, complete: !missing.length && !needResubmit.length };
}
