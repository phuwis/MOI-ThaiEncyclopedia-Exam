"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { Alert, Badge, Button, buttonVariants, Card, CardContent, CardHeader, CardTitle, Input, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { importQuestionsAction } from "@/lib/actions/dashboard/questions";

const LETTERS = ["ก", "ข", "ค", "ง", "จ"];

export function ImportForm({ roundId }: { roundId: string }) {
  const [state, action, pending] = useActionState(importQuestionsAction, undefined);
  // เก็บไฟล์ไว้เอง: React ล้างค่า input หลัง action จบ แต่ขั้นยืนยันต้องส่งไฟล์เดิม
  const [file, setFile] = useState<File | null>(null);
  const run = (mode: "preview" | "commit") => {
    if (!file) return;
    const fd = new FormData();
    fd.set("roundId", roundId);
    fd.set("mode", mode);
    fd.set("file", file);
    startTransition(() => action(fd));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-5">
          <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
            <li>ดาวน์โหลด template แล้วกรอกข้อสอบ (1 แถว = 1 ข้อ)</li>
            <li>อัปโหลดไฟล์ ระบบจะตรวจทุกแถวและแสดงตัวอย่างก่อน ยังไม่บันทึก</li>
            <li>ถ้าไม่มีแถวผิด กด &quot;ยืนยันนำเข้า&quot; · รหัสข้อที่มีอยู่แล้วจะถูกแก้ไข</li>
          </ol>
          <div className="flex flex-wrap items-center gap-3">
            <Input type="file" name="file" accept=".xlsx" className="max-w-sm py-1.5" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <Button type="button" variant="secondary" disabled={pending || !file} onClick={() => run("preview")}>
              {pending ? <Loader2 className="animate-spin" /> : <Upload />} ตรวจสอบไฟล์
            </Button>
            {state?.stage === "preview" && state.errors.length === 0 && (
              <Button type="button" disabled={pending} onClick={() => run("commit")}>
                <CheckCircle2 /> ยืนยันนำเข้า {state.questions.length} ข้อ
              </Button>
            )}
            <a href="/api/dashboard/questions/template" className={buttonVariants({ variant: "link" })}><Download /> ดาวน์โหลด template</a>
          </div>
        </CardContent>
      </Card>

      {state?.stage === "error" && <Alert variant="destructive">{state.message}</Alert>}
      {state?.stage === "done" && (
        <Alert variant="success">
          นำเข้าสำเร็จ: เพิ่มใหม่ {state.created} ข้อ · แก้ไข {state.updated} ข้อ{" "}
          <Link href={`/dashboard/questions?round=${roundId}`} className="underline">ไปที่คลังข้อสอบ</Link>
        </Alert>
      )}

      {state?.stage === "preview" && (
        <>
          {state.errors.length > 0 && (
            <Card className="border-red-200">
              <CardHeader><CardTitle className="text-red-700">พบ {state.errors.length} แถวที่ต้องแก้</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <THead><TR><TH>แถว</TH><TH>รหัสข้อ</TH><TH>ปัญหา</TH></TR></THead>
                  <TBody>
                    {state.errors.map((e, i) => (
                      <TR key={i}><TD>{e.row}</TD><TD className="font-mono text-xs">{e.code ?? "–"}</TD><TD className="text-red-700">{e.message}</TD></TR>
                    ))}
                  </TBody>
                </Table>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileSpreadsheet className="size-4" /> {state.filename}: ผ่าน {state.questions.length}/{state.total} แถว</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <THead><TR><TH>รหัส</TH><TH>คำถาม</TH><TH>ตัวเลือก</TH><TH>เฉลย</TH><TH>หมวด</TH><TH /></TR></THead>
                <TBody>
                  {state.questions.slice(0, 200).map((q) => (
                    <TR key={q.code}>
                      <TD className="font-mono text-xs">{q.code}</TD>
                      <TD className="max-w-md">{q.text}</TD>
                      <TD>{q.choices.length}</TD>
                      <TD>{LETTERS[q.correctIndex]}</TD>
                      <TD className="text-xs">{q.category ?? "–"}</TD>
                      <TD>{q.exists ? <Badge variant="warning">แก้ไขข้อเดิม</Badge> : <Badge>ใหม่</Badge>}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
