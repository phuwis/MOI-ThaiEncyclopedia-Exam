import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button, Input } from "@exam/ui";

export const metadata: Metadata = { title: "ตรวจสอบเกียรติบัตร" };

async function lookup(formData: FormData) {
  "use server";
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (code) redirect(`/verify/${encodeURIComponent(code)}`);
}

export default function VerifyPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <ShieldCheck className="mx-auto size-12 text-primary" />
      <h1 className="mt-3 text-center text-2xl font-bold">ตรวจสอบเกียรติบัตร</h1>
      <p className="mt-1 text-center text-sm text-muted-foreground">
        กรอกเลขที่เกียรติบัตร หรือสแกน QR บนเกียรติบัตร
      </p>
      <form action={lookup} className="mt-8 flex gap-2">
        <Input name="code" placeholder="เช่น ENC2569-000123" required aria-label="เลขที่เกียรติบัตร" />
        <Button>ตรวจสอบ</Button>
      </form>
    </div>
  );
}
