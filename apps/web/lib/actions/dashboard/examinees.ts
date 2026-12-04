"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@exam/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/session";

export async function setExamineeStatusAction(fd: FormData) {
  const admin = await requireAdmin("manageExaminees");
  const id = String(fd.get("id"));
  const status = fd.get("status") === "SUSPENDED" ? "SUSPENDED" : "ACTIVE";
  await prisma.examinee.update({ where: { id }, data: { status } });
  await audit(admin.id, status === "SUSPENDED" ? "suspend" : "unsuspend", "Examinee", id);
  revalidatePath(`/dashboard/examinees/${id}`);
}

/** ยกเลิกการสอบที่ค้าง (เช่น ผู้สอบแจ้งว่าระบบมีปัญหา) — ลบเฉพาะที่ยังไม่ส่ง */
export async function cancelAttemptAction(fd: FormData) {
  const admin = await requireAdmin("manageExaminees");
  const attemptId = String(fd.get("attemptId"));
  const a = await prisma.attempt.findUnique({ where: { id: attemptId } });
  if (a?.status === "IN_PROGRESS") {
    await prisma.attempt.delete({ where: { id: attemptId } });
    await audit(admin.id, "cancel-attempt", "Attempt", attemptId, { examineeId: a.examineeId });
  }
  revalidatePath(`/dashboard/examinees/${a?.examineeId}`);
}

export async function revokeCertificateAction(fd: FormData) {
  const admin = await requireAdmin("manageExaminees");
  const id = String(fd.get("certificateId"));
  const restore = fd.get("restore") === "1";
  const reason = String(fd.get("reason") ?? "").trim() || null;
  const c = await prisma.certificate.update({
    where: { id },
    data: restore ? { revokedAt: null, revokeReason: null } : { revokedAt: new Date(), revokeReason: reason },
  });
  await audit(admin.id, restore ? "restore-certificate" : "revoke-certificate", "Certificate", id, { reason });
  revalidatePath(`/dashboard/examinees/${c.examineeId}`);
}

/** ลบข้อมูลผู้สอบทั้งหมดตามคำขอ (PDPA) — ใบประกาศและผลสอบจะหายด้วย */
export async function eraseExamineeAction(fd: FormData) {
  const admin = await requireAdmin("manageExaminees");
  if (admin.role !== "SUPER_ADMIN") redirect("/dashboard?denied=1");
  const id = String(fd.get("id"));
  if (fd.get("confirm") !== "ลบ") redirect(`/dashboard/examinees/${id}?erase=confirm`);
  await prisma.examinee.delete({ where: { id } });
  await audit(admin.id, "erase", "Examinee", id, { reason: "PDPA request" });
  redirect("/dashboard/examinees?erased=1");
}
