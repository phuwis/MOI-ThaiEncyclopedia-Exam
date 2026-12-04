import "server-only";
import { headers } from "next/headers";
import { prisma, type Prisma } from "@exam/db";

/** บันทึกการกระทำของผู้ดูแลระบบ */
export async function audit(
  adminId: string,
  action: string,
  entity: string,
  entityId?: string | null,
  meta?: Prisma.InputJsonObject,
) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
  await prisma.auditLog.create({ data: { adminId, action, entity, entityId: entityId ?? null, meta, ip } });
}
