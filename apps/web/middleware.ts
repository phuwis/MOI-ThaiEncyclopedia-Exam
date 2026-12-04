import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: ["/dashboard/:path*", "/exam/:path*", "/history/:path*", "/certificates/:path*", "/consent"],
};
