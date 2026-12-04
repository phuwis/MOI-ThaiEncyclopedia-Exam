import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/500.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import "./globals.css";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  title: {
    default: "ทดสอบความรู้สารานุกรมไทย | กระทรวงมหาดไทย",
    template: "%s | ทดสอบความรู้สารานุกรมไทย",
  },
  description:
    "ศึกษาเนื้อหา ทำแบบทดสอบออนไลน์ และรับเกียรติบัตรจากหนังสือสารานุกรมไทย",
};

export const viewport: Viewport = {
  themeColor: "#1a0830",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        {/* ตั้งธีม (สว่าง/มืด) ก่อนหน้าเว็บแสดง กันหน้ากระพริบ */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
