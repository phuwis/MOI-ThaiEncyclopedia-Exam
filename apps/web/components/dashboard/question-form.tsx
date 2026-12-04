"use client";

import { useActionState, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Alert, Button, Card, CardContent, Checkbox, Field, Input, Textarea } from "@exam/ui";
import { saveQuestionAction } from "@/lib/actions/dashboard/questions";

const LETTERS = ["ก", "ข", "ค", "ง", "จ"];

export type QuestionFormValues = {
  id?: string;
  roundId: string;
  code: string;
  text: string;
  category: string;
  explanation: string;
  imageUrl: string;
  active: boolean;
  choices: string[];
  correct: number;
};

export function QuestionForm({ values, usedCount = 0 }: { values: QuestionFormValues; usedCount?: number }) {
  const [state, action, pending] = useActionState(saveQuestionAction, undefined);
  const [correct, setCorrect] = useState(values.correct);
  const [imageUrl, setImageUrl] = useState(values.imageUrl);
  const choices = [...values.choices, "", "", "", "", ""].slice(0, 5);

  return (
    <form action={action} className="max-w-3xl space-y-6">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <input type="hidden" name="roundId" value={values.roundId} />
      {state?.error && <Alert variant="destructive">{state.error}</Alert>}
      {usedCount > 0 && (
        <Alert variant="info">ข้อนี้ถูกสุ่มออกไปแล้ว {usedCount} ครั้ง การแก้ไขจะไม่กระทบคะแนนของคนที่สอบไปแล้ว (ระบบเก็บสำเนาข้อสอบไว้)</Alert>
      )}
      <Card>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-3">
          <Field label="รหัสข้อ" htmlFor="code"><Input id="code" name="code" defaultValue={values.code} required /></Field>
          <Field label="หมวด / บท" htmlFor="category" className="sm:col-span-2"><Input id="category" name="category" defaultValue={values.category} /></Field>
          <Field label="คำถาม" htmlFor="text" className="sm:col-span-3"><Textarea id="text" name="text" defaultValue={values.text} required rows={3} /></Field>
          <Field label="URL ภาพประกอบ (ไม่บังคับ)" htmlFor="imageUrl" className="sm:col-span-3">
            <Input id="imageUrl" name="imageUrl" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
          </Field>
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="max-h-40 rounded border object-contain sm:col-span-3" />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 pt-5">
          <p className="text-sm font-medium">ตัวเลือก <span className="font-normal text-muted-foreground">(เลือกวงกลมหน้าข้อที่ถูก · เว้นว่างได้ 3 ช่องท้าย)</span></p>
          {choices.map((c, i) => (
            <label key={i} className="flex items-center gap-3">
              <input type="radio" name="correct" value={i} checked={correct === i} onChange={() => setCorrect(i)} className="size-4 accent-primary" />
              <span className="w-5 text-sm font-medium">{LETTERS[i]}</span>
              <Input name={`choice${i}`} defaultValue={c} required={i < 2} className={correct === i ? "border-emerald-500" : ""} />
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid gap-4 pt-5">
          <Field label="คำอธิบายเฉลย (แสดงเมื่อเปิด 'แสดงเฉลยหลังส่ง')" htmlFor="explanation">
            <Textarea id="explanation" name="explanation" defaultValue={values.explanation} />
          </Field>
          <label className="flex items-center gap-2 text-sm"><Checkbox name="active" defaultChecked={values.active} /> ใช้งาน (ให้ระบบสุ่มข้อนี้ได้)</label>
        </CardContent>
      </Card>

      <Button size="lg" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />} บันทึก</Button>
    </form>
  );
}
