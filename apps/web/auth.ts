import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { citizenIdLast4 } from "@exam/core";
import { hashCitizenId } from "@exam/core/server";
import { prisma } from "@exam/db";
import { authConfig } from "./auth.config";
import { env } from "./lib/env";
import { mapThaIdClaims } from "./lib/auth/thaid-profile";
import { track } from "./lib/events";

class SuspendedError extends CredentialsSignin {
  code = "suspended";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    /**
     * ผู้สอบ: ThaID (OpenID Connect)
     * ระหว่างรอ DOPA ใช้ apps/mock-oidc — เปลี่ยนเป็นของจริงด้วย env OIDC_* เท่านั้น
     */
    {
      id: "thaid",
      name: env.oidc.name,
      type: "oidc",
      issuer: env.oidc.issuer,
      clientId: env.oidc.clientId,
      clientSecret: env.oidc.clientSecret,
      authorization: { params: { scope: env.oidc.scope } },
      checks: ["state"],
      async profile(claims) {
        const id = mapThaIdClaims(claims as Record<string, unknown>);
        const pidHash = hashCitizenId(id.pid, env.pidPepper);
        const data = {
          oidcSub: id.sub,
          title: id.title,
          firstName: id.firstName,
          lastName: id.lastName,
          birthYear: id.birthYear,
          province: id.province,
          lastLoginAt: new Date(),
        };
        const examinee = await prisma.examinee.upsert({
          where: { pidHash },
          update: data,
          create: { ...data, pidHash, pidLast4: citizenIdLast4(id.pid) },
        });
        await track("LOGIN", { examineeId: examinee.id });
        return {
          id: examinee.id,
          kind: "examinee" as const,
          name: `${examinee.title ?? ""}${examinee.firstName} ${examinee.lastName}`,
        };
      },
    },
    /** ผู้ดูแลระบบ: อีเมล + รหัสผ่าน */
    Credentials({
      id: "admin",
      name: "ผู้ดูแลระบบ",
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(raw);
        if (!parsed.success) return null;
        const admin = await prisma.adminUser.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
        // เทียบ hash เสมอ (กันเดาอีเมลจากเวลาตอบสนอง)
        const ok = await bcrypt.compare(parsed.data.password, admin?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
        if (!admin || !ok) return null;
        if (!admin.active) throw new SuspendedError();
        await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
        await prisma.auditLog.create({ data: { adminId: admin.id, action: "login", entity: "AdminUser", entityId: admin.id } });
        return { id: admin.id, kind: "admin" as const, role: admin.role, name: admin.name, email: admin.email };
      },
    }),
  ],
});
