import { z } from "zod";

/** แบบใบประกาศของแต่ละรอบ (เก็บใน ExamRound.certificate) แก้ได้จาก dashboard */
export const certificateTemplateSchema = z.object({
  /** หัวเรื่องใหญ่ เช่น "เกียรติบัตร" */
  heading: z.string().default("เกียรติบัตร"),
  /** หน่วยงานผู้ออก (บรรทัดบน) */
  issuer: z.string().default("สถาบันดำรงราชานุภาพ สำนักงานปลัดกระทรวงมหาดไทย"),
  /** ข้อความก่อนชื่อ */
  preamble: z.string().default("ขอมอบเกียรติบัตรฉบับนี้เพื่อแสดงว่า"),
  /** ข้อความหลังชื่อ ใช้ {round} แทนชื่อรอบ และ {score} แทนคะแนน */
  body: z
    .string()
    .default("ได้ผ่านการทดสอบความรู้จากหนังสือ {round}\nขอให้มีความสุข ความเจริญ สืบไป"),
  signers: z
    .array(
      z.object({
        name: z.string(),
        title: z.string(),
        signatureUrl: z.string().nullable().default(null),
      }),
    )
    .max(3)
    .default([{ name: "ชื่อ-นามสกุลผู้ลงนาม", title: "ตำแหน่ง", signatureUrl: null }]),
  backgroundUrl: z.string().nullable().default(null),
  logoUrl: z.string().nullable().default(null),
  /** สีหลักของกรอบและหัวเรื่อง */
  accentColor: z.string().default("#5b2a86"),
  /** แสดงคะแนนบนใบประกาศไหม */
  showScore: z.boolean().default(false),
});
export type CertificateTemplate = z.infer<typeof certificateTemplateSchema>;

export function parseCertificateTemplate(value: unknown): CertificateTemplate {
  const parsed = certificateTemplateSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : certificateTemplateSchema.parse({});
}

/** เลขที่ใบประกาศ เช่น ENC2569-000123 */
export function formatCertificateNumber(year: number, seq: number): string {
  return `ENC${year}-${String(seq).padStart(6, "0")}`;
}

/** ชื่อบนใบประกาศ */
export function certificateDisplayName(p: { title?: string | null; firstName: string; lastName: string }): string {
  return [p.title?.trim(), `${p.firstName} ${p.lastName}`.trim()].filter(Boolean).join("");
}

/** ชื่อแบบปิดบังสำหรับหน้าตรวจสอบสาธารณะ: "สมชาย ใ***" */
export function maskName(firstName: string, lastName: string): string {
  const first = [...lastName][0] ?? "";
  return `${firstName} ${first}***`;
}

export function fillTemplate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);
}
