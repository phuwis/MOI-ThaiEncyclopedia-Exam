import type { AdminRole } from "@exam/db";
import "next-auth";
import "next-auth/jwt";

type Kind = "examinee" | "admin";

declare module "next-auth" {
  interface User {
    kind?: Kind;
    role?: AdminRole;
  }
  interface Session {
    user: {
      id: string;
      kind: Kind;
      name: string;
      role?: AdminRole;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    kind?: Kind;
    role?: AdminRole;
  }
}
