"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@exam/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/session";

const ROLES = ["SUPER_ADMIN", "EXAM_MANAGER", "CONTENT_MANAGER", "VIEWER"] as const;
const password = z.string().min(10, "รหัสผ่านอย่างน้อย 10 ตัวอักษร");

export async function createAdminAction(_prev: { error?: string; ok?: boolean } | undefined, fd: FormData) {
  const me = await requireAdmin("manageAdmins");
  const parsed = z
    .object({ email: z.string().email("อีเมลไม่ถูกต้อง"), name: z.string().trim().min(1, "กรุณาใส่ชื่อ"), role: z.enum(ROLES), password })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(", ") };
  try {
    const a = await prisma.adminUser.create({
      data: {
        email: parsed.data.email.toLowerCase(),
        name: parsed.data.name,
        role: parsed.data.role,
        passwordHash: await bcrypt.hash(parsed.data.password, 12),
      },
    });
    await audit(me.id, "create", "AdminUser", a.id, { role: a.role });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { error: "อีเมลนี้มีอยู่แล้ว" };
    throw e;
  }
  revalidatePath("/dashboard/admins");
  return { ok: true };
}

export async function updateAdminAction(fd: FormData) {
  const me = await requireAdmin("manageAdmins");
  const id = String(fd.get("id"));
  if (id === me.id) return; // กันลดสิทธิ์/ปิดบัญชีตัวเอง
  const role = z.enum(ROLES).parse(fd.get("role"));
  const active = fd.get("active") === "on";
  await prisma.adminUser.update({ where: { id }, data: { role, active } });
  await audit(me.id, "update", "AdminUser", id, { role, active });
  revalidatePath("/dashboard/admins");
}

export async function resetAdminPasswordAction(fd: FormData) {
  const me = await requireAdmin("manageAdmins");
  const id = String(fd.get("id"));
  const pw = password.safeParse(fd.get("password"));
  if (!pw.success) return;
  await prisma.adminUser.update({ where: { id }, data: { passwordHash: await bcrypt.hash(pw.data, 12) } });
  await audit(me.id, "reset-password", "AdminUser", id);
  revalidatePath("/dashboard/admins");
}
