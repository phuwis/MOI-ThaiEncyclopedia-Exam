import "server-only";
import ExcelJS from "exceljs";
import { IMPORT_COLUMNS } from "@exam/core";

/** อ่าน sheet แรกของไฟล์ .xlsx เป็น array 2 มิติ */
export async function readFirstSheet(buffer: ArrayBuffer): Promise<unknown[][]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const rows: unknown[][] = [];
  ws.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const values = (row.values as unknown[]).slice(1); // exceljs เริ่ม index 1
    rows[rowNumber - 1] = values.map((v) => (v instanceof Date ? v.toISOString() : v));
  });
  return Array.from(rows, (r) => r ?? []);
}

/** สร้างไฟล์ Excel ข้อสอบ (ใช้ทั้ง template และ export) */
export async function buildQuestionWorkbook(
  rows: Record<(typeof IMPORT_COLUMNS)[number]["key"], string>[],
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "ระบบข้อสอบออนไลน์";
  const ws = wb.addWorksheet("ข้อสอบ", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = IMPORT_COLUMNS.map((c) => ({
    header: c.label,
    key: c.key,
    width: c.key === "text" ? 60 : c.key.startsWith("choice") ? 28 : c.key === "explanation" ? 40 : 14,
  }));
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B2A86" } };
  rows.forEach((r) => ws.addRow(r));
  ws.getColumn("text").alignment = { wrapText: true, vertical: "top" };

  const help = wb.addWorksheet("วิธีใช้");
  help.columns = [{ width: 24 }, { width: 80 }];
  help.addRows([
    ["คอลัมน์", "คำอธิบาย"],
    ...IMPORT_COLUMNS.map((c) => [c.label, c.required ? "จำเป็น" : "ไม่บังคับ"]),
    [],
    ["รหัสข้อ", "ใช้จับคู่ข้อเดิม: นำเข้ารหัสเดิมซ้ำ = แก้ไขข้อเดิม (คะแนนของคนที่สอบไปแล้วไม่เปลี่ยน)"],
    ["คำตอบที่ถูก", "ใส่ ก ข ค ง จ หรือ 1-5"],
    ["ใช้งาน", "N = ปิดไม่ให้สุ่มออก (ไม่ลบข้อมูลเดิม)"],
  ]);
  help.getRow(1).font = { bold: true };

  return Buffer.from(await wb.xlsx.writeBuffer());
}
