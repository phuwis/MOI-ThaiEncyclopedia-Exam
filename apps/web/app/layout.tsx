import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/500.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import "@fontsource/ibm-plex-sans-thai/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ทดสอบความรู้สารานุกรมไทย | กระทรวงมหาดไทย",
    template: "%s | ทดสอบความรู้สารานุกรมไทย",
  },
  description: "ศึกษาเนื้อหา ทำแบบทดสอบออนไลน์ และรับเกียรติบัตรจากหนังสือสารานุกรมไทย",
};

export const viewport: Viewport = {
  themeColor: "#1a0830",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
