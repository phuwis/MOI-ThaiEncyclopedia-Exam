import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Download } from "lucide-react";
import { formatNumber, ITEM_FLAG_LABELS } from "@exam/core";
import {
  Alert, Badge, Button, buttonVariants, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Table, TBody, TD, TH, THead, TR, cn,
} from "@exam/ui";
import { SimpleBarChart, TrendChart } from "@/components/dashboard/charts/charts";
import { Funnel, Heatmap, InlineBar } from "@/components/dashboard/charts/static-charts";
import { PageHeader, StatCard } from "@/components/dashboard/page-header";
import { RoundPicker } from "@/components/dashboard/round-picker";
import {
  getAttemptsToPass, getContentEngagement, getDailyTrend, getDemographics, getHeatmap, getItemAnalysis, getOverview,
  getScoreDistribution, parseRange, type Range,
} from "@/lib/analytics";
import { resolveRound } from "@/lib/dashboard-round";
import { getCurrentRound } from "@/lib/rounds";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "สถิติเชิงลึก" };
export const dynamic = "force-dynamic";

const TABS = [
  { id: "overview", label: "ภาพรวม" },
  { id: "items", label: "วิเคราะห์ข้อสอบ" },
  { id: "people", label: "ผู้สอบ" },
  { id: "content", label: "เนื้อหา & วิดีโอ" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const pct = (v: number | null | undefined, d = 1) => (v === null || v === undefined ? "–" : `${(v * 100).toFixed(d)}%`);
const dur = (s: number | null) => (s === null ? "–" : s < 60 ? `${Math.round(s)} วินาที` : `${Math.floor(s / 60)} นาที ${Math.round(s % 60)} วินาที`);

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ round?: string; from?: string; to?: string; tab?: string }>;
}) {
  await requireAdmin("viewAnalytics");
  const sp = await searchParams;
  const current = await getCurrentRound();
  const { rounds, round } = await resolveRound(sp.round ?? current?.id);
  if (!round) return <Alert>ยังไม่มีรอบสอบ</Alert>;

  const tab: Tab = TABS.some((t) => t.id === sp.tab) ? (sp.tab as Tab) : "overview";
  const { from, to, fromDay, toDay } = parseRange(sp.from, sp.to);
  const range: Range = { from, to, roundId: round.id };
  const qs = (patch: Record<string, string>) => `?${new URLSearchParams({ round: round.id, from: fromDay, to: toDay, tab, ...patch })}`;

  return (
    <>
      <PageHeader
        title="สถิติเชิงลึก"
        description={`${round.title} · ${fromDay} ถึง ${toDay} (เวลาไทย)`}
        actions={
          <a href={`/api/dashboard/export/attempts?round=${round.id}&from=${fromDay}&to=${toDay}`} className={buttonVariants({ variant: "outline" })}>
            <Download /> ส่งออกผลสอบ (Excel)
          </a>
        }
      />

      {/* ตัวกรองแถวเดียว */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <RoundPicker rounds={rounds} value={round.id} />
        <form className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="round" value={round.id} />
          <input type="hidden" name="tab" value={tab} />
          <Input type="date" name="from" defaultValue={fromDay} className="w-auto" aria-label="ตั้งแต่" />
          <span className="text-sm text-muted-foreground">ถึง</span>
          <Input type="date" name="to" defaultValue={toDay} className="w-auto" aria-label="ถึง" />
          <Button variant="secondary">ใช้ช่วงนี้</Button>
        </form>
        <div className="flex gap-1 text-xs">
          {[7, 30, 90].map((d) => {
            const f = new Date(Date.now() - (d - 1) * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
            return <Link key={d} href={qs({ from: f, to: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }) })} className={buttonVariants({ variant: "ghost", size: "sm" })}>{d} วัน</Link>;
          })}
          <Link href={qs({ from: round.opensAt.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }), to: new Date(Math.min(Date.now(), round.closesAt.getTime())).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }) })} className={buttonVariants({ variant: "ghost", size: "sm" })}>ทั้งรอบ</Link>
        </div>
      </div>

      <nav className="mb-6 flex gap-1 border-b" aria-label="หมวดสถิติ">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={qs({ tab: t.id })}
            className={cn("-mb-px border-b-2 px-4 py-2 text-sm", tab === t.id ? "border-primary font-medium text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "overview" && <OverviewTab range={range} passPercent={round.passPercent} />}
      {tab === "items" && <ItemsTab range={range} />}
      {tab === "people" && <PeopleTab range={range} />}
      {tab === "content" && <ContentTab range={range} />}
    </>
  );
}

async function OverviewTab({ range, passPercent }: { range: Range; passPercent: number }) {
  const [ov, trend, heat, hist, toPass] = await Promise.all([
    getOverview(range), getDailyTrend(range), getHeatmap(range), getScoreDistribution(range), getAttemptsToPass(range),
  ]);
  const k = ov.kpi;
  const passBin = Math.floor(passPercent / 10);
  const totalDevices = ov.devices.reduce((s, d) => s + d.count, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="ผู้เข้าชม (session)" value={formatNumber(k.visitors)} />
        <StatCard label="ผู้สอบใหม่" value={formatNumber(k.newExaminees)} />
        <StatCard label="ส่งคำตอบ (ครั้ง)" value={formatNumber(k.attempts)} />
        <StatCard label="อัตราผ่านต่อครั้ง" value={pct(k.passRate)} />
        <StatCard label="คะแนนเฉลี่ย" value={k.avgPercent === null ? "–" : `${k.avgPercent.toFixed(1)}%`} />
        <StatCard label="เวลาทำ (มัธยฐาน)" value={dur(k.medianSeconds)} hint={`90% ทำเสร็จใน ${dur(k.p90Seconds)}`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>เส้นทางผู้ใช้ (Funnel)</CardTitle>
            <CardDescription>นับเป็นจำนวนคน/session ไม่ซ้ำ · ตัวเลขในวงเล็บคือ % ที่ไปต่อจากขั้นก่อนหน้า</CardDescription>
          </CardHeader>
          <CardContent><Funnel steps={ov.funnel} /></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>การกระจายคะแนน</CardTitle>
            <CardDescription>จำนวนครั้งในแต่ละช่วงคะแนน (%) · แท่งสีอ่อน = ต่ำกว่าเกณฑ์ผ่าน</CardDescription>
          </CardHeader>
          <CardContent><SimpleBarChart data={hist} xKey="range" yKey="count" label="จำนวนครั้ง" highlight={passBin} /></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>แนวโน้มรายวัน</CardTitle>
          <CardDescription>จำนวนครั้งที่เริ่มสอบ ส่งคำตอบ และสอบผ่าน</CardDescription>
        </CardHeader>
        <CardContent>
          <TrendChart
            data={trend}
            series={[
              { key: "started", label: "เริ่มสอบ" },
              { key: "submitted", label: "ส่งคำตอบ" },
              { key: "passed", label: "สอบผ่าน" },
            ]}
          />
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-muted-foreground">ดูเป็นตาราง</summary>
            <Table className="mt-2">
              <THead><TR><TH>วันที่</TH><TH className="text-right">ผู้เข้าชม</TH><TH className="text-right">เริ่มสอบ</TH><TH className="text-right">ส่ง</TH><TH className="text-right">ผ่าน</TH></TR></THead>
              <TBody>
                {trend.filter((t) => t.visitors || t.started).map((t) => (
                  <TR key={t.day}><TD>{t.day}</TD><TD className="text-right">{t.visitors}</TD><TD className="text-right">{t.started}</TD><TD className="text-right">{t.submitted}</TD><TD className="text-right">{t.passed}</TD></TR>
                ))}
              </TBody>
            </Table>
          </details>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>ผู้เข้าชมรายวัน</CardTitle></CardHeader>
          <CardContent><TrendChart data={trend} series={[{ key: "visitors", label: "ผู้เข้าชม" }]} /></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>ช่วงเวลาที่คนเริ่มสอบ</CardTitle>
            <CardDescription>ใช้วางแผนประชาสัมพันธ์และเตรียมเซิร์ฟเวอร์ช่วงคนเยอะ</CardDescription>
          </CardHeader>
          <CardContent><Heatmap grid={heat} /></CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>สอบผ่านในครั้งที่</CardTitle></CardHeader>
          <CardContent><SimpleBarChart data={toPass} xKey="label" yKey="count" label="คน" height={180} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>อุปกรณ์ที่ใช้สอบ</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {ov.devices.map((d) => (
              <div key={d.device} className="grid grid-cols-[80px_1fr_56px] items-center gap-3 text-sm">
                <span>{{ mobile: "มือถือ", tablet: "แท็บเล็ต", desktop: "คอมพิวเตอร์" }[d.device] ?? d.device}</span>
                <InlineBar value={d.count} max={totalDevices} />
                <span className="text-right tabular-nums">{pct(totalDevices ? d.count / totalDevices : 0, 0)}</span>
              </div>
            ))}
            {!ov.devices.length && <p className="text-sm text-muted-foreground">ยังไม่มีข้อมูล</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>เกียรติบัตร</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <StatCard label="ออกใหม่" value={formatNumber(k.certificates)} />
            <StatCard label="ถูกตรวจสอบ (QR)" value={formatNumber(k.verifications)} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function ItemsTab({ range }: { range: Range }) {
  const { items, categories, attemptCount, unused } = await getItemAnalysis(range);
  const flagged = items.filter((i) => i.flag);
  const LETTERS = ["ก", "ข", "ค", "ง", "จ"];

  return (
    <div className="space-y-6">
      <Alert variant="info">
        วิเคราะห์จาก {formatNumber(attemptCount)} ครั้งที่ส่งคำตอบ · <b>ความยาก (p)</b> = สัดส่วนที่ตอบถูก ·
        <b> อำนาจจำแนก (D)</b> = p ของกลุ่มคะแนนสูง 27% ลบกลุ่มต่ำ 27% (ควร ≥ 0.2) · ต้องมีผู้ตอบ ≥ 20 คนจึงแจ้งเตือน
      </Alert>
      {unused > 0 && <Alert variant="warning">มี {unused} ข้อที่เปิดใช้งานแต่ยังไม่เคยถูกสุ่มออกในช่วงนี้</Alert>}

      <div className="grid gap-6 xl:grid-cols-[1fr_2fr]">
        <Card>
          <CardHeader><CardTitle>ตอบถูกรายหมวด</CardTitle><CardDescription>หมวดที่ตอบถูกน้อย = เนื้อหาควรอธิบายเพิ่ม</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {categories.map((c) => (
              <div key={c.category} className="grid grid-cols-[1fr_120px_48px] items-center gap-3 text-sm">
                <span className="truncate">{c.category} <span className="text-xs text-muted-foreground">({c.items} ข้อ)</span></span>
                <InlineBar value={c.rate} max={1} tone={c.rate < 0.5 ? "bad" : "primary"} />
                <span className="text-right tabular-nums">{pct(c.rate, 0)}</span>
              </div>
            ))}
            {!categories.length && <p className="text-sm text-muted-foreground">ยังไม่มีข้อมูล</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4 text-amber-600" /> ข้อที่ควรทบทวน ({flagged.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {flagged.slice(0, 10).map((i) => (
              <Link key={i.questionId} href={`/dashboard/questions/${i.questionId}`} className="flex items-center gap-3 rounded-lg border p-3 text-sm hover:bg-muted/50">
                <span className="font-mono text-xs">{i.code}</span>
                <span className="line-clamp-1 flex-1">{i.text}</span>
                <Badge variant="warning">{ITEM_FLAG_LABELS[i.flag!]}</Badge>
              </Link>
            ))}
            {!flagged.length && <p className="text-sm text-muted-foreground">ไม่มีข้อที่ผิดปกติ</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>รายข้อ (เรียงจากยากไปง่าย)</CardTitle><CardDescription>คลิกเพื่อดูว่าผู้สอบเลือกตัวเลือกไหน — ตัวลวงที่ไม่มีใครเลือกควรปรับ</CardDescription></CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR><TH>รหัส</TH><TH>คำถาม</TH><TH className="text-right">ผู้ตอบ</TH><TH className="w-40">ตอบถูก (p)</TH><TH className="text-right">D</TH><TH className="text-right">ไม่ตอบ</TH><TH className="text-right">เวลา</TH></TR>
            </THead>
            <TBody>
              {items.map((i) => (
                <TR key={i.questionId} className="align-top">
                  <TD className="font-mono text-xs">{i.code}{!i.active && <Badge variant="secondary" className="ml-1">ปิด</Badge>}</TD>
                  <TD className="max-w-md">
                    <details>
                      <summary className="cursor-pointer list-none"><span className="line-clamp-2">{i.text}</span>{i.flag && <Badge variant="warning" className="mt-1">{ITEM_FLAG_LABELS[i.flag]}</Badge>}</summary>
                      <ul className="mt-2 space-y-1.5">
                        {i.choices.map((c, ci) => {
                          const share = i.responses ? c.count / i.responses : 0;
                          return (
                            <li key={c.id} className="grid grid-cols-[1fr_80px_44px] items-center gap-2 text-xs">
                              <span className={cn(c.isCorrect && "font-semibold text-emerald-700")}>{LETTERS[ci]}. {c.text}{c.isCorrect && " ✓"}{!c.isCorrect && c.count === 0 && i.responses >= 20 && <span className="text-amber-700"> (ไม่มีใครเลือก)</span>}</span>
                              <InlineBar value={share} max={1} tone={c.isCorrect ? "good" : "primary"} />
                              <span className="text-right tabular-nums">{pct(share, 0)}</span>
                            </li>
                          );
                        })}
                        {i.otherVersionCount > 0 && <li className="text-xs text-muted-foreground">+ {i.otherVersionCount} คำตอบจากเวอร์ชันก่อนแก้ไข</li>}
                      </ul>
                    </details>
                  </TD>
                  <TD className="text-right tabular-nums">{formatNumber(i.responses)}</TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <InlineBar value={i.difficulty} max={1} tone={i.difficulty < 0.2 ? "bad" : "primary"} />
                      <span className="w-10 text-right text-xs tabular-nums">{pct(i.difficulty, 0)}</span>
                    </div>
                  </TD>
                  <TD className={cn("text-right tabular-nums", i.discrimination !== null && i.discrimination < 0.2 && "text-red-600")}>{i.discrimination?.toFixed(2) ?? "–"}</TD>
                  <TD className="text-right tabular-nums">{pct(i.blankRate, 0)}</TD>
                  <TD className="text-right text-xs tabular-nums">{i.medianTimeMs ? `${Math.round(i.medianTimeMs / 1000)} วิ` : "–"}</TD>
                </TR>
              ))}
              {!items.length && <TR><TD colSpan={7} className="py-10 text-center text-muted-foreground">ยังไม่มีข้อมูลการตอบในช่วงนี้</TD></TR>}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

async function PeopleTab({ range }: { range: Range }) {
  const { provinces, ages } = await getDemographics(range);
  const maxPeople = Math.max(1, ...provinces.map((p) => p.people));
  return (
    <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
      <Card>
        <CardHeader><CardTitle>รายจังหวัด</CardTitle><CardDescription>จากที่อยู่ตามทะเบียนบ้านใน ThaID (ไม่ระบุตัวบุคคล)</CardDescription></CardHeader>
        <CardContent>
          <Table>
            <THead><TR><TH>จังหวัด</TH><TH className="w-48">ผู้สอบ</TH><TH className="text-right">ครั้งที่สอบ</TH><TH className="text-right">ผ่าน (คน)</TH><TH className="text-right">อัตราผ่าน</TH><TH className="text-right">คะแนนเฉลี่ย</TH></TR></THead>
            <TBody>
              {provinces.map((p) => (
                <TR key={p.province}>
                  <TD>{p.province}</TD>
                  <TD><div className="flex items-center gap-2"><InlineBar value={p.people} max={maxPeople} /><span className="w-10 text-right text-xs tabular-nums">{formatNumber(p.people)}</span></div></TD>
                  <TD className="text-right tabular-nums">{formatNumber(p.attempts)}</TD>
                  <TD className="text-right tabular-nums">{formatNumber(p.passed)}</TD>
                  <TD className="text-right tabular-nums">{pct(p.people ? p.passed / p.people : 0, 0)}</TD>
                  <TD className="text-right tabular-nums">{p.avg === null ? "–" : `${p.avg.toFixed(1)}%`}</TD>
                </TR>
              ))}
              {!provinces.length && <TR><TD colSpan={6} className="py-10 text-center text-muted-foreground">ยังไม่มีข้อมูล</TD></TR>}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <Card className="h-fit">
        <CardHeader><CardTitle>ช่วงอายุ</CardTitle></CardHeader>
        <CardContent>
          <SimpleBarChart data={ages} xKey="group" yKey="people" label="ผู้สอบ" height={240} />
          <Table className="mt-3">
            <THead><TR><TH>อายุ</TH><TH className="text-right">ผู้สอบ</TH><TH className="text-right">ผ่าน</TH></TR></THead>
            <TBody>{ages.map((a) => <TR key={a.group}><TD>{a.group}</TD><TD className="text-right">{a.people}</TD><TD className="text-right">{pct(a.people ? a.passed / a.people : 0, 0)}</TD></TR>)}</TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

async function ContentTab({ range }: { range: Range }) {
  const c = await getContentEngagement(range);
  const maxViews = Math.max(1, ...c.pages.map((p) => p.views));
  const read = c.readVsPass.find((r) => r.readFirst);
  const notRead = c.readVsPass.find((r) => !r.readFirst);
  const MS = [25, 50, 75, 90, 100];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <StatCard label="อัตราผ่าน: อ่านเนื้อหาก่อนสอบ" value={pct(read?.passRate)} hint={`${formatNumber(read?.attempts ?? 0)} ครั้ง`} />
        <StatCard label="อัตราผ่าน: ไม่ได้อ่านก่อนสอบ" value={pct(notRead?.passRate)} hint={`${formatNumber(notRead?.attempts ?? 0)} ครั้ง`} />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>การเข้าชมหน้าเนื้อหา</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <THead><TR><TH>หน้า</TH><TH className="w-48">เข้าชม</TH><TH className="text-right">session</TH></TR></THead>
              <TBody>
                {c.pages.map((p) => (
                  <TR key={p.id}>
                    <TD>{p.title}</TD>
                    <TD><div className="flex items-center gap-2"><InlineBar value={p.views} max={maxViews} /><span className="w-10 text-right text-xs tabular-nums">{formatNumber(p.views)}</span></div></TD>
                    <TD className="text-right tabular-nums">{formatNumber(p.sessions)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>แหล่งที่มาของผู้เข้าชม</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <THead><TR><TH>เว็บไซต์ที่ส่งต่อมา</TH><TH className="text-right">session</TH></TR></THead>
              <TBody>{c.referrers.map((r) => <TR key={r.ref}><TD>{r.ref}</TD><TD className="text-right tabular-nums">{formatNumber(r.sessions)}</TD></TR>)}</TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>การดูวิดีโอ</CardTitle><CardDescription>จำนวน session ที่ดูถึงแต่ละช่วงของวิดีโอ — ถ้าลดลงเร็ว วิดีโออาจยาวหรือน่าเบื่อเกินไป</CardDescription></CardHeader>
        <CardContent>
          <Table>
            <THead><TR><TH>หน้า</TH><TH>วิดีโอ</TH>{MS.map((m) => <TH key={m} className="text-right">{m}%</TH>)}</TR></THead>
            <TBody>
              {c.videos.map((v) => (
                <TR key={`${v.pageId}${v.videoId}`}>
                  <TD>{v.pageTitle}</TD>
                  <TD className="font-mono text-xs">{v.videoId}</TD>
                  {MS.map((m) => <TD key={m} className="text-right tabular-nums">{formatNumber(v.milestones[m] ?? 0)}</TD>)}
                </TR>
              ))}
              {!c.videos.length && <TR><TD colSpan={7} className="py-8 text-center text-muted-foreground">ยังไม่มีข้อมูลการดูวิดีโอ</TD></TR>}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
