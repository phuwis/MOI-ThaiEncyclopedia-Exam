import { z } from "zod";

/**
 * รูปแบบไฟล์ Excel นำเข้าข้อสอบ (แถวแรกเป็นหัวตาราง)
 * key = ชื่อฟิลด์ภายใน, label = หัวคอลัมน์ใน template, aliases = ชื่อหัวคอลัมน์อื่นที่ยอมรับ
 */
export const IMPORT_COLUMNS = [
  { key: "code", label: "รหัสข้อ", aliases: ["code", "รหัส"], required: true, example: "Q001" },
  { key: "text", label: "คำถาม", aliases: ["question", "โจทย์"], required: true, example: "ข้อใดคือ..." },
  { key: "choice1", label: "ตัวเลือก ก", aliases: ["choice1", "a", "ก"], required: true, example: "คำตอบที่ 1" },
  { key: "choice2", label: "ตัวเลือก ข", aliases: ["choice2", "b", "ข"], required: true, example: "คำตอบที่ 2" },
  { key: "choice3", label: "ตัวเลือก ค", aliases: ["choice3", "c", "ค"], required: false, example: "คำตอบที่ 3" },
  { key: "choice4", label: "ตัวเลือก ง", aliases: ["choice4", "d", "ง"], required: false, example: "คำตอบที่ 4" },
  { key: "choice5", label: "ตัวเลือก จ", aliases: ["choice5", "e", "จ"], required: false, example: "" },
  { key: "answer", label: "คำตอบที่ถูก", aliases: ["answer", "เฉลย"], required: true, example: "ก" },
  { key: "category", label: "หมวด", aliases: ["category", "บท"], required: false, example: "เล่ม 1 บทที่ 2" },
  { key: "explanation", label: "คำอธิบายเฉลย", aliases: ["explanation"], required: false, example: "" },
  { key: "imageUrl", label: "URL ภาพประกอบ", aliases: ["image", "imageurl", "ภาพ"], required: false, example: "" },
  { key: "active", label: "ใช้งาน (Y/N)", aliases: ["active", "ใช้งาน"], required: false, example: "Y" },
] as const;

type ColumnKey = (typeof IMPORT_COLUMNS)[number]["key"];

const ANSWER_MAP: Record<string, number> = {
  ก: 1, ข: 2, ค: 3, ง: 4, จ: 5,
  a: 1, b: 2, c: 3, d: 4, e: 5,
  "1": 1, "2": 2, "3": 3, "4": 4, "5": 5,
};

export const importedQuestionSchema = z.object({
  code: z.string().trim().min(1, "ต้องมีรหัสข้อ").max(50),
  text: z.string().trim().min(1, "ต้องมีคำถาม"),
  choices: z.array(z.string().trim().min(1)).min(2, "ต้องมีตัวเลือกอย่างน้อย 2 ข้อ").max(5),
  correctIndex: z.number().int().min(0),
  category: z.string().trim().nullable(),
  explanation: z.string().trim().nullable(),
  imageUrl: z.string().trim().url("URL ภาพไม่ถูกต้อง").nullable(),
  active: z.boolean(),
});
export type ImportedQuestion = z.infer<typeof importedQuestionSchema>;

export type ImportRowError = { row: number; code?: string; message: string };

const normHeader = (s: unknown) => String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");

function cell(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object" && v !== null && "text" in v) return String((v as { text: unknown }).text ?? "");
  if (typeof v === "object" && v !== null && "result" in v) return String((v as { result: unknown }).result ?? "");
  return String(v).trim();
}

/**
 * แปลงแถวจาก Excel เป็นข้อสอบ
 * @param rows array 2 มิติ แถวแรกเป็นหัวตาราง
 * @returns ข้อที่ผ่าน + ข้อผิดพลาดรายแถว (เลขแถวตรงกับ Excel)
 */
export function parseQuestionRows(rows: unknown[][]): { questions: ImportedQuestion[]; errors: ImportRowError[] } {
  const errors: ImportRowError[] = [];
  const questions: ImportedQuestion[] = [];
  const [header, ...body] = rows;
  if (!header) return { questions, errors: [{ row: 1, message: "ไฟล์ว่าง" }] };

  // จับคู่คอลัมน์จากหัวตาราง
  const colIndex = new Map<ColumnKey, number>();
  header.forEach((h, i) => {
    const n = normHeader(h);
    const col = IMPORT_COLUMNS.find(
      (c) => normHeader(c.label) === n || c.aliases.some((a) => normHeader(a) === n),
    );
    if (col && !colIndex.has(col.key)) colIndex.set(col.key, i);
  });
  const missing = IMPORT_COLUMNS.filter((c) => c.required && !colIndex.has(c.key));
  if (missing.length) {
    return {
      questions,
      errors: [{ row: 1, message: `ไม่พบคอลัมน์: ${missing.map((m) => m.label).join(", ")}` }],
    };
  }

  const seen = new Set<string>();
  body.forEach((r, idx) => {
    const rowNo = idx + 2;
    const get = (k: ColumnKey) => {
      const i = colIndex.get(k);
      return i === undefined ? "" : cell(r[i]);
    };
    if (r.every((v) => cell(v) === "")) return; // ข้ามแถวว่าง

    const code = get("code");
    const choices = (["choice1", "choice2", "choice3", "choice4", "choice5"] as const)
      .map((k) => get(k))
      .filter((c) => c !== "");
    const answerRaw = get("answer").toLowerCase();
    const answerNo = ANSWER_MAP[answerRaw];

    if (answerNo === undefined) {
      errors.push({ row: rowNo, code, message: `คำตอบที่ถูก "${get("answer")}" ไม่ถูกต้อง (ใช้ ก-จ หรือ 1-5)` });
      return;
    }
    if (answerNo > choices.length) {
      errors.push({ row: rowNo, code, message: `เฉลยข้อ ${answerRaw} แต่มีตัวเลือกแค่ ${choices.length} ข้อ` });
      return;
    }
    if (code && seen.has(code)) {
      errors.push({ row: rowNo, code, message: `รหัสข้อ ${code} ซ้ำในไฟล์` });
      return;
    }
    if (new Set(choices).size !== choices.length) {
      errors.push({ row: rowNo, code, message: "มีตัวเลือกซ้ำกัน" });
      return;
    }

    const activeRaw = get("active").toLowerCase();
    const parsed = importedQuestionSchema.safeParse({
      code,
      text: get("text"),
      choices,
      correctIndex: answerNo - 1,
      category: get("category") || null,
      explanation: get("explanation") || null,
      imageUrl: get("imageUrl") || null,
      active: !["n", "no", "0", "false", "ไม่"].includes(activeRaw),
    });
    if (!parsed.success) {
      errors.push({ row: rowNo, code, message: parsed.error.issues.map((i) => i.message).join(", ") });
      return;
    }
    seen.add(code);
    questions.push(parsed.data);
  });

  return { questions, errors };
}
