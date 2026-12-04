"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import type { CertificateTemplate } from "@exam/core";
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Field, Input, Select, Textarea } from "@exam/ui";
import { saveRoundAction } from "@/lib/actions/dashboard/rounds";

export type RoundFormValues = {
  id?: string;
  year: number;
  slug: string;
  title: string;
  description: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  opensAt: string;
  closesAt: string;
  questionCount: number;
  passPercent: number;
  timeLimitMinutes: number | null;
  maxAttempts: number | null;
  cooldownMinutes: number;
  shuffleChoices: boolean;
  showAnswers: boolean;
  requireContent: boolean;
  certificate: CertificateTemplate;
};

export function RoundForm({ values }: { values: RoundFormValues }) {
  const [state, action, pending] = useActionState(saveRoundAction, undefined);
  const c = values.certificate;
  const signers = [0, 1, 2].map((i) => c.signers[i] ?? { name: "", title: "", signatureUrl: null });

  return (
    <form action={action} className="space-y-6">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      {state?.error && <Alert variant="destructive">{state.error}</Alert>}
      {state?.ok && <Alert variant="success">บันทึกแล้ว</Alert>}

      <Card>
        <CardHeader><CardTitle>ข้อมูลรอบสอบ</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="ปี (พ.ศ.)" htmlFor="year"><Input id="year" name="year" type="number" defaultValue={values.year} required /></Field>
          <Field label="slug (ใช้ใน URL)" htmlFor="slug"><Input id="slug" name="slug" defaultValue={values.slug} required /></Field>
          <Field label="ชื่อรอบ" htmlFor="title" className="sm:col-span-2"><Input id="title" name="title" defaultValue={values.title} required /></Field>
          <Field label="คำอธิบาย (แสดงหน้าแรก)" htmlFor="description" className="sm:col-span-2">
            <Textarea id="description" name="description" defaultValue={values.description} />
          </Field>
          <Field label="สถานะ" htmlFor="status">
            <Select id="status" name="status" defaultValue={values.status}>
              <option value="DRAFT">ฉบับร่าง</option>
              <option value="PUBLISHED">เผยแพร่</option>
              <option value="ARCHIVED">เก็บถาวร</option>
            </Select>
          </Field>
          <div />
          <Field label="เปิดสอบ (เวลาไทย)" htmlFor="opensAt"><Input id="opensAt" name="opensAt" type="datetime-local" defaultValue={values.opensAt} required /></Field>
          <Field label="ปิดสอบ (เวลาไทย)" htmlFor="closesAt"><Input id="closesAt" name="closesAt" type="datetime-local" defaultValue={values.closesAt} required /></Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>กติกา</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <Field label="จำนวนข้อต่อครั้ง" htmlFor="questionCount"><Input id="questionCount" name="questionCount" type="number" min={1} defaultValue={values.questionCount} /></Field>
          <Field label="เกณฑ์ผ่าน (%)" htmlFor="passPercent"><Input id="passPercent" name="passPercent" type="number" min={1} max={100} defaultValue={values.passPercent} /></Field>
          <Field label="เวลา (นาที)" hint="เว้นว่าง = ไม่จำกัด" htmlFor="timeLimitMinutes"><Input id="timeLimitMinutes" name="timeLimitMinutes" type="number" min={1} defaultValue={values.timeLimitMinutes ?? ""} /></Field>
          <Field label="สอบได้สูงสุด (ครั้ง)" hint="เว้นว่าง = ไม่จำกัด" htmlFor="maxAttempts"><Input id="maxAttempts" name="maxAttempts" type="number" min={1} defaultValue={values.maxAttempts ?? ""} /></Field>
          <Field label="เว้นระยะก่อนสอบใหม่ (นาที)" htmlFor="cooldownMinutes"><Input id="cooldownMinutes" name="cooldownMinutes" type="number" min={0} defaultValue={values.cooldownMinutes} /></Field>
          <div className="space-y-3 pt-6 sm:col-span-3">
            <label className="flex items-center gap-2 text-sm"><Checkbox name="shuffleChoices" defaultChecked={values.shuffleChoices} /> สลับลำดับตัวเลือก</label>
            <label className="flex items-center gap-2 text-sm"><Checkbox name="showAnswers" defaultChecked={values.showAnswers} /> แสดงเฉลยหลังส่ง (เสี่ยงเฉลยหลุด)</label>
            <label className="flex items-center gap-2 text-sm"><Checkbox name="requireContent" defaultChecked={values.requireContent} /> ต้องดูวิดีโอที่ตั้งเป็น &quot;ต้องดู&quot; ให้จบก่อนสอบ</label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>แบบเกียรติบัตร</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="หน่วยงานผู้ออก" htmlFor="certIssuer" className="sm:col-span-2"><Input id="certIssuer" name="certIssuer" defaultValue={c.issuer} /></Field>
          <Field label="หัวเรื่อง" htmlFor="certHeading"><Input id="certHeading" name="certHeading" defaultValue={c.heading} /></Field>
          <Field label="สีหลัก" htmlFor="certAccent"><Input id="certAccent" name="certAccent" type="color" defaultValue={c.accentColor} className="h-10 p-1" /></Field>
          <Field label="ข้อความก่อนชื่อ" htmlFor="certPreamble" className="sm:col-span-2"><Input id="certPreamble" name="certPreamble" defaultValue={c.preamble} /></Field>
          <Field label="ข้อความหลังชื่อ" hint="ใช้ {round} แทนชื่อรอบ, {score} แทนคะแนน" htmlFor="certBody" className="sm:col-span-2">
            <Textarea id="certBody" name="certBody" defaultValue={c.body} />
          </Field>
          <Field label="URL ภาพพื้นหลัง (A4 แนวนอน)" hint="อัปโหลดที่ คลังสื่อ แล้วคัดลอก URL มาวาง" htmlFor="certBackground"><Input id="certBackground" name="certBackground" defaultValue={c.backgroundUrl ?? ""} /></Field>
          <Field label="URL โลโก้" htmlFor="certLogo"><Input id="certLogo" name="certLogo" defaultValue={c.logoUrl ?? ""} /></Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><Checkbox name="certShowScore" defaultChecked={c.showScore} /> แสดงคะแนนบนเกียรติบัตร</label>
          {signers.map((s, i) => (
            <fieldset key={i} className="grid gap-3 rounded-lg border p-3 sm:col-span-2 sm:grid-cols-3">
              <legend className="px-1 text-xs text-muted-foreground">ผู้ลงนามคนที่ {i + 1}{i > 0 && " (ไม่บังคับ)"}</legend>
              <Input name={`signer${i + 1}Name`} placeholder="ชื่อ-นามสกุล" defaultValue={s.name} />
              <Input name={`signer${i + 1}Title`} placeholder="ตำแหน่ง" defaultValue={s.title} />
              <Input name={`signer${i + 1}Sig`} placeholder="URL ภาพลายเซ็น (PNG พื้นใส)" defaultValue={s.signatureUrl ?? ""} />
            </fieldset>
          ))}
        </CardContent>
      </Card>

      <div className="sticky bottom-4 flex justify-end">
        <Button size="lg" disabled={pending} className="shadow-lg">
          {pending ? <Loader2 className="animate-spin" /> : <Save />} บันทึก
        </Button>
      </div>
    </form>
  );
}
