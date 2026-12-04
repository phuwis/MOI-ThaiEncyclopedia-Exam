/**
 * ส่วนที่ใช้ได้เฉพาะฝั่งเซิร์ฟเวอร์ (Node) — import จาก "@exam/core/server"
 * แยกออกมาเพื่อให้ "@exam/core" ใช้ใน client component ได้
 */
import { createHmac } from "node:crypto";
import { normalizeCitizenId } from "./citizen-id";

/**
 * HMAC ของเลขบัตร ใช้เป็น key ค้นหาในฐานข้อมูล
 * ระบบเก็บค่านี้แทนเลขบัตรจริง (PDPA: data minimization)
 */
export function hashCitizenId(input: string, pepper: string): string {
  if (!pepper || pepper.length < 16) {
    throw new Error("PID_PEPPER ต้องยาวอย่างน้อย 16 ตัวอักษร");
  }
  return createHmac("sha256", pepper).update(normalizeCitizenId(input)).digest("hex");
}
