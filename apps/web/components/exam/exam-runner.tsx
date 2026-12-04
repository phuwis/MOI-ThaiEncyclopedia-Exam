"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Clock, CloudOff, Loader2, Send } from "lucide-react";
import type { PublicQuestion } from "@exam/core";
import { Button, Progress, cn } from "@exam/ui";
import { saveAnswerAction, submitExamAction } from "@/lib/actions/exam";

const LETTERS = ["ก", "ข", "ค", "ง", "จ"];

type SaveState = "idle" | "saving" | "saved" | "error";

function formatClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function ExamRunner({
  attemptId,
  roundTitle,
  questions,
  expiresAt,
  serverNow,
}: {
  attemptId: string;
  roundTitle: string;
  questions: PublicQuestion[];
  expiresAt: string | null;
  serverNow: string;
}) {
  const [answers, setAnswers] = useState<Record<number, string | null>>(() =>
    Object.fromEntries(questions.map((q) => [q.order, q.selectedChoiceId])),
  );
  const [index, setIndex] = useState(() => {
    const firstBlank = questions.findIndex((q) => !q.selectedChoiceId);
    return firstBlank === -1 ? 0 : firstBlank;
  });
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [confirming, setConfirming] = useState(false);
  const [closedMessage, setClosedMessage] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();

  // นาฬิกาอิงเวลาเซิร์ฟเวอร์ (กันเครื่องผู้สอบตั้งเวลาผิด)
  const offset = useMemo(() => new Date(serverNow).getTime() - Date.now(), [serverNow]);
  const deadline = expiresAt ? new Date(expiresAt).getTime() : null;
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(t);
  }, [offset]);
  const remaining = deadline ? deadline - now : null;

  // เวลาที่ใช้กับข้อปัจจุบัน
  const shownAt = useRef(Date.now());
  useEffect(() => {
    shownAt.current = Date.now();
  }, [index]);

  // คิวคำตอบที่ยังไม่ได้บันทึก (เน็ตหลุดก็ยังอยู่ในคิว) — ส่งทีละชุด ไม่ซ้อนกัน
  const pending = useRef(new Map<number, { choiceId: string | null; timeSpentMs: number }>());
  const flushing = useRef<Promise<boolean> | null>(null);
  const flush = useCallback(async (): Promise<boolean> => {
    if (flushing.current) {
      // มีรอบส่งค้างอยู่ รอให้จบแล้วส่งของใหม่ต่อ
      await flushing.current;
      return pending.current.size ? flush() : true;
    }
    if (!pending.current.size) return true;
    const run = (async () => {
      setSaveState("saving");
      for (const [order, v] of [...pending.current]) {
        const res = await saveAnswerAction({ attemptId, order, ...v }).catch(() => ({ ok: false as const, error: "network" }));
        if (res.ok) {
          const now = pending.current.get(order);
          // ลบออกจากคิวเฉพาะถ้าไม่ได้เปลี่ยนคำตอบระหว่างส่ง
          if (now === v) pending.current.delete(order);
          else if (now) pending.current.set(order, { ...now, timeSpentMs: Math.max(0, now.timeSpentMs - v.timeSpentMs) });
        } else if ("closed" in res && res.closed) {
          setClosedMessage(res.error);
          pending.current.clear();
          return false;
        } else {
          setSaveState("error");
          return false;
        }
      }
      setSaveState("saved");
      return true;
    })();
    flushing.current = run;
    try {
      return await run;
    } finally {
      flushing.current = null;
    }
  }, [attemptId]);

  useEffect(() => {
    const t = setInterval(() => {
      if (pending.current.size) void flush();
    }, 5000);
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", onOnline);
    };
  }, [flush]);

  const q = questions[index]!;
  const answeredCount = Object.values(answers).filter(Boolean).length;
  const unanswered = questions.filter((x) => !answers[x.order]).map((x) => x.order);

  const choose = (choiceId: string) => {
    const timeSpentMs = Date.now() - shownAt.current;
    shownAt.current = Date.now();
    setAnswers((a) => ({ ...a, [q.order]: choiceId }));
    const prev = pending.current.get(q.order);
    pending.current.set(q.order, { choiceId, timeSpentMs: (prev?.timeSpentMs ?? 0) + timeSpentMs });
    void flush();
  };

  const submit = useCallback(() => {
    startSubmit(async () => {
      await flush();
      await submitExamAction(attemptId);
    });
  }, [attemptId, flush]);

  // หมดเวลา → ส่งอัตโนมัติ
  const autoSubmitted = useRef(false);
  useEffect(() => {
    if (remaining !== null && remaining <= 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      submit();
    }
  }, [remaining, submit]);

  // คีย์ลัด: 1-5 เลือกคำตอบ, ←/→ เปลี่ยนข้อ
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirming || (e.target as HTMLElement)?.tagName === "INPUT") return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.choices.length) choose(q.choices[n - 1]!.id);
      if (e.key === "ArrowRight") setIndex((i) => Math.min(questions.length - 1, i + 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (closedMessage) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <AlertTriangle className="mx-auto size-10 text-amber-600" />
        <p className="mt-3 text-lg font-semibold">{closedMessage}</p>
        <Button className="mt-6" onClick={() => location.assign(`/exam/${attemptId}/result`)}>ดูผลการทดสอบ</Button>
      </div>
    );
  }

  const lowTime = remaining !== null && remaining < 5 * 60_000;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      {/* แถบสถานะ */}
      <div className="sticky top-16 z-30 -mx-4 mb-6 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <p className="min-w-0 flex-1 truncate text-sm font-medium">{roundTitle}</p>
          <span className="text-sm text-muted-foreground">ตอบแล้ว {answeredCount}/{questions.length}</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-live="polite">
            {saveState === "saving" && (<><Loader2 className="size-3.5 animate-spin" /> กำลังบันทึก</>)}
            {saveState === "saved" && (<><CheckCircle2 className="size-3.5 text-emerald-600" /> บันทึกแล้ว</>)}
            {saveState === "error" && (<><CloudOff className="size-3.5 text-red-600" /> ยังไม่ได้บันทึก (จะลองใหม่)</>)}
          </span>
          {remaining !== null && (
            <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm font-semibold tabular-nums", lowTime ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300" : "bg-muted")}>
              <Clock className="size-4" /> {formatClock(remaining)}
            </span>
          )}
        </div>
        <Progress value={(answeredCount / questions.length) * 100} className="mt-3 h-1.5" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        {/* คำถาม */}
        <section aria-labelledby="q-title">
          <p className="text-sm font-medium text-primary">ข้อที่ {q.order} จาก {questions.length}</p>
          <h1 id="q-title" className="mt-2 text-xl font-semibold leading-relaxed">{q.text}</h1>
          {q.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={q.imageUrl} alt="ภาพประกอบคำถาม" className="mt-4 max-h-80 rounded-xl border object-contain" />
          )}

          <div role="radiogroup" aria-labelledby="q-title" className="mt-6 space-y-3">
            {q.choices.map((c, i) => {
              const selected = answers[q.order] === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(c.id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition",
                    selected ? "border-primary bg-secondary" : "border-border hover:border-primary/40 hover:bg-muted/50",
                  )}
                >
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold", selected ? "bg-primary text-primary-foreground" : "bg-muted")}>
                    {LETTERS[i]}
                  </span>
                  <span className="pt-1">{c.text}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            <Button variant="outline" onClick={() => setIndex((i) => i - 1)} disabled={index === 0}>
              <ArrowLeft /> ข้อก่อนหน้า
            </Button>
            {index < questions.length - 1 ? (
              <Button onClick={() => setIndex((i) => i + 1)}>
                ข้อถัดไป <ArrowRight />
              </Button>
            ) : (
              <Button onClick={() => setConfirming(true)}>
                <Send /> ส่งคำตอบ
              </Button>
            )}
          </div>
        </section>

        {/* ผังข้อ */}
        <aside className="h-fit rounded-xl border bg-card p-4 lg:sticky lg:top-40">
          <p className="mb-3 text-sm font-medium">ผังข้อสอบ</p>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((x, i) => (
              <button
                key={x.order}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`ไปข้อ ${x.order}${answers[x.order] ? " (ตอบแล้ว)" : ""}`}
                className={cn(
                  "aspect-square rounded-lg text-sm font-medium transition",
                  i === index && "ring-2 ring-ring ring-offset-1",
                  answers[x.order] ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70",
                )}
              >
                {x.order}
              </button>
            ))}
          </div>
          <Button variant="secondary" className="mt-4 w-full" onClick={() => setConfirming(true)}>
            <Send /> ส่งคำตอบ
          </Button>
        </aside>
      </div>

      {/* ยืนยันการส่ง */}
      {confirming && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="w-full max-w-md rounded-2xl bg-background p-6 shadow-xl">
            <h2 id="confirm-title" className="text-lg font-semibold">ยืนยันการส่งคำตอบ</h2>
            {unanswered.length > 0 ? (
              <p className="mt-2 text-sm text-amber-700">
                ยังไม่ได้ตอบ {unanswered.length} ข้อ (ข้อ {unanswered.slice(0, 10).join(", ")}
                {unanswered.length > 10 ? " …" : ""}) ข้อที่ไม่ได้ตอบจะนับเป็นผิด
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">ตอบครบทุกข้อแล้ว เมื่อส่งแล้วจะแก้ไขไม่ได้</p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirming(false)} disabled={submitting}>กลับไปตรวจ</Button>
              <Button onClick={submit} disabled={submitting}>
                {submitting ? <Loader2 className="animate-spin" /> : <Send />} ส่งคำตอบ
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
