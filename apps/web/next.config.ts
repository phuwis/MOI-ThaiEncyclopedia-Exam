import path from "node:path";
import { config as loadDotenv } from "dotenv";
import type { NextConfig } from "next";

// ใช้ .env ที่ root ของ monorepo (ไฟล์เดียวทั้งโปรเจค)
loadDotenv({ path: path.resolve(import.meta.dirname, "../../.env"), quiet: true });

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.resolve(import.meta.dirname, "../.."),
  transpilePackages: ["@exam/core", "@exam/db", "@exam/ui"],
  serverExternalPackages: ["exceljs"],
  poweredByHeader: false,
  experimental: {
    serverActions: { bodySizeLimit: "20mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
