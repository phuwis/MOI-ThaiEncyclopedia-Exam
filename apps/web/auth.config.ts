import type { NextAuthConfig } from "next-auth";

/**
 * ส่วนที่ใช้ได้ทั้งใน middleware (edge) และฝั่งเซิร์ฟเวอร์
 * ห้าม import Prisma หรือ bcrypt ที่นี่
 */
const EXAMINEE_PATHS = /^\/(exam|history|certificates|consent)(\/|$)/;

export const authConfig = {
  pages: { signIn: "/login", error: "/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  trustHost: true,
  // ชื่อ cookie เฉพาะโปรเจคนี้ กันชนกับโปรเจคอื่นบน localhost (cookie ไม่แยกตาม port)
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-exam.session-token"
          : "exam.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname, search } = request.nextUrl;
      const kind = auth?.user?.kind;
      const back = encodeURIComponent(pathname + search);

      if (pathname.startsWith("/dashboard")) {
        if (pathname === "/dashboard/login") return true;
        if (kind === "admin") return true;
        return Response.redirect(
          new URL(`/dashboard/login?callbackUrl=${back}`, request.nextUrl),
        );
      }
      if (EXAMINEE_PATHS.test(pathname)) {
        if (kind === "examinee") return true;
        return Response.redirect(
          new URL(`/login?callbackUrl=${back}`, request.nextUrl),
        );
      }
      return true;
    },
    jwt({ token, user, account }) {
      if (user) {
        // OAuth: Auth.js สุ่ม user.id ใหม่ทุกครั้ง ค่าที่ profile() คืนมา (Examinee.id) อยู่ใน providerAccountId
        token.uid =
          account?.type === "oidc" ? account.providerAccountId : user.id;
        token.kind = user.kind;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user = {
        ...session.user,
        id: token.uid ?? "",
        kind: token.kind ?? "examinee",
        name: token.name ?? "",
        role: token.role,
      };
      return session;
    },
  },
} satisfies NextAuthConfig;
