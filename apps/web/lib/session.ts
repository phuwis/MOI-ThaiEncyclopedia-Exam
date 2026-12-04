import "server-only";
import { redirect } from "next/navigation";
import { prisma, type AdminRole } from "@exam/db";
import { auth } from "@/auth";

/** ผู้สอบที่ login อยู่ (null ถ้าไม่ได้ login) */
export async function getExaminee() {
  const session = await auth();
  if (session?.user?.kind !== "examinee" || !session.user.id) return null;
  return prisma.examinee.findUnique({ where: { id: session.user.id } });
}

/**
 * ต้องเป็นผู้สอบที่ login แล้ว ยอมรับประกาศความเป็นส่วนตัวแล้ว และไม่ถูกระงับ
 * @param opts.allowNoConsent ใช้ในหน้า /consent เอง
 */
export async function requireExaminee(opts: { allowNoConsent?: boolean; callbackUrl?: string } = {}) {
  const examinee = await getExaminee();
  if (!examinee) redirect(`/login${opts.callbackUrl ? `?callbackUrl=${encodeURIComponent(opts.callbackUrl)}` : ""}`);
  if (!opts.allowNoConsent && !examinee.consentAt) {
    redirect(`/consent${opts.callbackUrl ? `?callbackUrl=${encodeURIComponent(opts.callbackUrl)}` : ""}`);
  }
  return examinee;
}

/** สิทธิ์ของแต่ละบทบาท */
export const PERMISSIONS = {
  manageExams: ["SUPER_ADMIN", "EXAM_MANAGER"],
  manageContent: ["SUPER_ADMIN", "CONTENT_MANAGER"],
  manageExaminees: ["SUPER_ADMIN", "EXAM_MANAGER"],
  viewAnalytics: ["SUPER_ADMIN", "EXAM_MANAGER", "CONTENT_MANAGER", "VIEWER"],
  manageAdmins: ["SUPER_ADMIN"],
  viewAudit: ["SUPER_ADMIN"],
} as const satisfies Record<string, readonly AdminRole[]>;
export type Permission = keyof typeof PERMISSIONS;

export function can(role: AdminRole | undefined, permission: Permission): boolean {
  return !!role && (PERMISSIONS[permission] as readonly AdminRole[]).includes(role);
}

/** ต้องเป็นผู้ดูแลที่ยัง active และมีสิทธิ์ตามที่กำหนด */
export async function requireAdmin(permission?: Permission) {
  const session = await auth();
  if (session?.user?.kind !== "admin") redirect("/dashboard/login");
  const admin = await prisma.adminUser.findUnique({ where: { id: session.user.id } });
  if (!admin || !admin.active) redirect("/dashboard/login");
  if (permission && !can(admin.role, permission)) redirect("/dashboard?denied=1");
  return admin;
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: "ผู้ดูแลสูงสุด",
  EXAM_MANAGER: "จัดการข้อสอบ",
  CONTENT_MANAGER: "จัดการเนื้อหา",
  VIEWER: "ดูรายงาน",
};
