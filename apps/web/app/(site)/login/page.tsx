import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Fingerprint, ShieldCheck, Smartphone } from "lucide-react";
import { Alert, Button } from "@exam/ui";
import { auth } from "@/auth";
import { loginWithThaId } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

const ERRORS: Record<string, string> = {
  OAuthCallbackError: "ยืนยันตัวตนกับ ThaID ไม่สำเร็จ กรุณาลองใหม่",
  Configuration: "ระบบยืนยันตัวตนยังตั้งค่าไม่ครบ กรุณาติดต่อผู้ดูแลระบบ",
  AccessDenied: "คุณยกเลิกการยืนยันตัวตน",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const { callbackUrl, error } = await searchParams;
  const session = await auth();
  if (session?.user?.kind === "examinee") redirect(callbackUrl?.startsWith("/") ? callbackUrl : "/exam");
  const isMock = process.env.OIDC_ISSUER?.includes("localhost");

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border bg-card p-8 shadow-sm">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
          <Fingerprint className="size-7" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-bold">เข้าสู่ระบบ</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">ยืนยันตัวตนด้วยแอป ThaID ของกรมการปกครอง</p>

        {error && (
          <Alert variant="destructive" className="mt-5">
            {ERRORS[error] ?? "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่"}
          </Alert>
        )}

        <form action={loginWithThaId} className="mt-6">
          <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/exam"} />
          <Button size="lg" className="w-full">
            <Fingerprint /> เข้าสู่ระบบด้วย ThaID
          </Button>
        </form>

        <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
          <li className="flex gap-2">
            <Smartphone className="mt-0.5 size-4 shrink-0" />
            บนคอมพิวเตอร์ ให้สแกน QR ด้วยแอป ThaID · บนมือถือ ระบบจะเปิดแอปให้อัตโนมัติ
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            ระบบใช้ชื่อ-นามสกุลเพื่อพิมพ์เกียรติบัตร และไม่เก็บเลขประจำตัวประชาชนฉบับเต็ม
          </li>
        </ul>

        {isMock && (
          <Alert variant="warning" className="mt-6 text-xs">
            โหมดพัฒนา: กำลังใช้ ThaID จำลอง (mock-oidc) — ยังไม่ได้เชื่อมต่อกับกรมการปกครอง
          </Alert>
        )}
      </div>
    </div>
  );
}
