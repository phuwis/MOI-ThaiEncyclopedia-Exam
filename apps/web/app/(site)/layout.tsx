import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TrackPageView } from "@/components/track-page-view";

/**
 * Layout หน้าผู้สอบ
 * - .site-theme: ขอบเขตของโหมดมืด (หลังบ้าน/เกียรติบัตรไม่ได้รับผล)
 * - #site-main: เป้าของเอฟเฟกต์เบลอ/จางตอนเลื่อนถึง footer
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-theme flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader />
      <main id="site-main" className="relative z-10 w-full flex-1 pb-8">
        {children}
      </main>
      <SiteFooter />
      <TrackPageView />
    </div>
  );
}
