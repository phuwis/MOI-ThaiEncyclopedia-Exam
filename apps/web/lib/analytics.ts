import "server-only";
import { AGE_GROUPS, ageGroup, flagItem, scoreHistogram, type ItemStat } from "@exam/core";
import { prisma } from "@exam/db";

/**
 * Query สำหรับหน้าสถิติเชิงลึก
 * - วัน/ชั่วโมงคิดตามเวลาไทย: ((col AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok') เพราะฐานข้อมูลเก็บ UTC
 * - คำนวณใน SQL เป็นหลัก รองรับข้อมูลหลักแสนครั้งสอบ
 *   (ถ้าโตกว่านั้น ให้ worker สรุปเป็นตารางรายวันไว้ล่วงหน้า)
 */

export type Range = { from: Date; to: Date; roundId: string };

const n = (v: unknown) => Number(v ?? 0);

/** แปลง ?from=YYYY-MM-DD&to=YYYY-MM-DD เป็นช่วงเวลา (ค่าเริ่มต้น 30 วันล่าสุด) */
export function parseRange(from?: string, to?: string) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const toDay = /^\d{4}-\d{2}-\d{2}$/.test(to ?? "") ? to! : today;
  const def = new Date(new Date(`${toDay}T00:00:00+07:00`).getTime() - 29 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const fromDay = /^\d{4}-\d{2}-\d{2}$/.test(from ?? "") ? from! : def;
  return {
    fromDay,
    toDay,
    from: new Date(`${fromDay}T00:00:00+07:00`),
    to: new Date(`${toDay}T23:59:59.999+07:00`),
  };
}

// ───────────────────────── ภาพรวม ─────────────────────────

export async function getOverview({ from, to, roundId }: Range) {
  const attemptWhere = { roundId, startedAt: { gte: from, lte: to } };

  const [
    visitors, contentViewers, loggedIn, started, submitted, passed, printed,
    agg, duration, certs, verifies, newExaminees, devices,
  ] = await Promise.all([
    prisma.$queryRaw<{ c: bigint }[]>`SELECT COUNT(DISTINCT "sessionId") c FROM "Event" WHERE type = 'PAGE_VIEW' AND "createdAt" BETWEEN ${from} AND ${to}`,
    prisma.$queryRaw<{ c: bigint }[]>`SELECT COUNT(DISTINCT "sessionId") c FROM "Event" WHERE type = 'CONTENT_VIEW' AND "createdAt" BETWEEN ${from} AND ${to}`,
    prisma.$queryRaw<{ c: bigint }[]>`SELECT COUNT(DISTINCT "examineeId") c FROM "Event" WHERE type = 'LOGIN' AND "createdAt" BETWEEN ${from} AND ${to}`,
    prisma.attempt.groupBy({ by: ["examineeId"], where: attemptWhere }).then((r) => r.length),
    prisma.attempt.groupBy({ by: ["examineeId"], where: { ...attemptWhere, status: { not: "IN_PROGRESS" } } }).then((r) => r.length),
    prisma.attempt.groupBy({ by: ["examineeId"], where: { ...attemptWhere, passed: true } }).then((r) => r.length),
    prisma.$queryRaw<{ c: bigint }[]>`SELECT COUNT(DISTINCT "examineeId") c FROM "Event" WHERE type = 'CERT_PRINT' AND "roundId" = ${roundId} AND "createdAt" BETWEEN ${from} AND ${to}`,
    prisma.attempt.aggregate({
      where: { ...attemptWhere, status: { not: "IN_PROGRESS" } },
      _count: true,
      _avg: { percent: true },
    }),
    prisma.$queryRaw<{ med: number | null; p90: number | null }[]>`
      SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM ("submittedAt" - "startedAt"))) med,
             percentile_cont(0.9) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM ("submittedAt" - "startedAt"))) p90
      FROM "Attempt" WHERE "roundId" = ${roundId} AND status = 'SUBMITTED' AND "startedAt" BETWEEN ${from} AND ${to}`,
    prisma.certificate.count({ where: { roundId, issuedAt: { gte: from, lte: to } } }),
    prisma.event.count({ where: { type: "CERT_VERIFY", createdAt: { gte: from, lte: to } } }),
    prisma.examinee.count({ where: { createdAt: { gte: from, lte: to } } }),
    prisma.attempt.groupBy({ by: ["device"], where: attemptWhere, _count: true }),
  ]);
  const passedAttempts = await prisma.attempt.count({ where: { ...attemptWhere, passed: true } });

  return {
    kpi: {
      visitors: n(visitors[0]?.c),
      newExaminees,
      attempts: agg._count,
      passRate: agg._count ? passedAttempts / agg._count : null,
      avgPercent: agg._avg.percent,
      medianSeconds: duration[0]?.med ?? null,
      p90Seconds: duration[0]?.p90 ?? null,
      certificates: certs,
      verifications: verifies,
    },
    funnel: [
      { label: "ผู้เข้าชมเว็บไซต์", value: n(visitors[0]?.c) },
      { label: "เปิดอ่านเนื้อหา", value: n(contentViewers[0]?.c) },
      { label: "เข้าสู่ระบบด้วย ThaID", value: n(loggedIn[0]?.c) },
      { label: "เริ่มทำแบบทดสอบ", value: started },
      { label: "ส่งคำตอบ", value: submitted },
      { label: "สอบผ่าน", value: passed },
      { label: "พิมพ์เกียรติบัตร", value: n(printed[0]?.c) },
    ],
    devices: devices.map((d) => ({ device: d.device ?? "ไม่ทราบ", count: d._count })),
  };
}

/** แนวโน้มรายวัน: ผู้เข้าชม / เริ่มสอบ / ส่ง / ผ่าน */
export async function getDailyTrend({ from, to, roundId }: Range) {
  const [visits, attempts] = await Promise.all([
    prisma.$queryRaw<{ d: Date; c: bigint }[]>`
      SELECT (("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok')::date d, COUNT(DISTINCT "sessionId") c FROM "Event"
      WHERE type = 'PAGE_VIEW' AND "createdAt" BETWEEN ${from} AND ${to} GROUP BY 1`,
    prisma.$queryRaw<{ d: Date; started: bigint; submitted: bigint; passed: bigint }[]>`
      SELECT (("startedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok')::date d, COUNT(*) started,
             COUNT(*) FILTER (WHERE status <> 'IN_PROGRESS') submitted,
             COUNT(*) FILTER (WHERE passed) passed
      FROM "Attempt" WHERE "roundId" = ${roundId} AND "startedAt" BETWEEN ${from} AND ${to} GROUP BY 1`,
  ]);
  const key = (d: Date) => d.toISOString().slice(0, 10);
  const v = new Map(visits.map((r) => [key(r.d), n(r.c)]));
  const a = new Map(attempts.map((r) => [key(r.d), r]));
  const out: { day: string; visitors: number; started: number; submitted: number; passed: number }[] = [];
  for (let t = from.getTime(); t <= to.getTime(); t += 86_400_000) {
    const day = new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
    const r = a.get(day);
    out.push({ day, visitors: v.get(day) ?? 0, started: n(r?.started), submitted: n(r?.submitted), passed: n(r?.passed) });
  }
  return out;
}

/** ช่วงเวลาที่คนเริ่มสอบ: วันในสัปดาห์ × ชั่วโมง */
export async function getHeatmap({ from, to, roundId }: Range) {
  const rows = await prisma.$queryRaw<{ dow: number; hour: number; c: bigint }[]>`
    SELECT EXTRACT(DOW FROM (("startedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok'))::int dow, EXTRACT(HOUR FROM (("startedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Bangkok'))::int "hour", COUNT(*) c
    FROM "Attempt" WHERE "roundId" = ${roundId} AND "startedAt" BETWEEN ${from} AND ${to} GROUP BY 1, 2`;
  const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const r of rows) grid[r.dow]![r.hour] = n(r.c);
  return grid;
}

export async function getScoreDistribution({ from, to, roundId }: Range) {
  const attempts = await prisma.attempt.findMany({
    where: { roundId, startedAt: { gte: from, lte: to }, status: { not: "IN_PROGRESS" } },
    select: { percent: true },
  });
  return scoreHistogram(attempts.map((a) => a.percent ?? 0));
}

/** ผู้ที่สอบผ่าน ผ่านในครั้งที่เท่าไร */
export async function getAttemptsToPass({ roundId }: Range) {
  const rows = await prisma.$queryRaw<{ n: bigint; c: bigint }[]>`
    SELECT t.n, COUNT(*) c FROM (
      SELECT a."examineeId", COUNT(*) n FROM "Attempt" a
      JOIN "Attempt" p ON p."examineeId" = a."examineeId" AND p."roundId" = a."roundId" AND p.passed
      WHERE a."roundId" = ${roundId} AND a."startedAt" <= p."startedAt"
      GROUP BY a."examineeId"
    ) t GROUP BY t.n ORDER BY t.n`;
  const buckets = [
    { label: "ครั้งแรก", count: 0 },
    { label: "ครั้งที่ 2", count: 0 },
    { label: "ครั้งที่ 3", count: 0 },
    { label: "4 ครั้งขึ้นไป", count: 0 },
  ];
  for (const r of rows) buckets[Math.min(3, n(r.n) - 1)]!.count += n(r.c);
  return buckets;
}

// ───────────────────────── รายข้อ ─────────────────────────

export type ItemRow = ItemStat & {
  code: string;
  text: string;
  category: string | null;
  active: boolean;
  choices: { id: string; text: string; isCorrect: boolean; count: number }[];
  otherVersionCount: number;
};

export async function getItemAnalysis({ from, to, roundId }: Range) {
  const [stats, choiceCounts, questions, attemptCount] = await Promise.all([
    prisma.$queryRaw<{ questionId: string; responses: bigint; correct: bigint; pu: number | null; pl: number | null; blank: bigint; med: number | null }[]>`
      WITH s AS (
        SELECT id, NTILE(100) OVER (ORDER BY score DESC) pct FROM "Attempt"
        WHERE "roundId" = ${roundId} AND status <> 'IN_PROGRESS' AND "startedAt" BETWEEN ${from} AND ${to}
      )
      SELECT i."questionId",
             COUNT(*) responses,
             COUNT(*) FILTER (WHERE i."isCorrect") correct,
             AVG(CASE WHEN s.pct <= 27 THEN i."isCorrect"::int END)::float pu,
             AVG(CASE WHEN s.pct > 73 THEN i."isCorrect"::int END)::float pl,
             COUNT(*) FILTER (WHERE i."selectedChoiceId" IS NULL) blank,
             percentile_cont(0.5) WITHIN GROUP (ORDER BY NULLIF(i."timeSpentMs", 0)) med
      FROM "AttemptItem" i JOIN s ON s.id = i."attemptId"
      GROUP BY i."questionId"`,
    prisma.$queryRaw<{ questionId: string; choiceId: string; c: bigint }[]>`
      SELECT i."questionId", i."selectedChoiceId" "choiceId", COUNT(*) c
      FROM "AttemptItem" i JOIN "Attempt" a ON a.id = i."attemptId"
      WHERE a."roundId" = ${roundId} AND a.status <> 'IN_PROGRESS' AND a."startedAt" BETWEEN ${from} AND ${to}
        AND i."selectedChoiceId" IS NOT NULL
      GROUP BY 1, 2`,
    prisma.question.findMany({ where: { roundId }, include: { choices: { orderBy: { order: "asc" } } } }),
    prisma.attempt.count({ where: { roundId, status: { not: "IN_PROGRESS" }, startedAt: { gte: from, lte: to } } }),
  ]);

  const counts = new Map<string, Map<string, number>>();
  for (const r of choiceCounts) {
    const m = counts.get(r.questionId) ?? new Map<string, number>();
    m.set(r.choiceId, n(r.c));
    counts.set(r.questionId, m);
  }
  const qById = new Map(questions.map((q) => [q.id, q]));

  const items: ItemRow[] = stats.flatMap((s) => {
    const q = qById.get(s.questionId);
    if (!q) return [];
    const responses = n(s.responses);
    const difficulty = responses ? n(s.correct) / responses : 0;
    const discrimination = attemptCount >= 10 && s.pu !== null && s.pl !== null ? Math.round((s.pu - s.pl) * 100) / 100 : null;
    const cc = counts.get(q.id) ?? new Map();
    const known = q.choices.reduce((sum, c) => sum + (cc.get(c.id) ?? 0), 0);
    const answered = [...cc.values()].reduce((a, b) => a + b, 0);
    return [{
      questionId: q.id,
      code: q.code,
      text: q.text,
      category: q.category,
      active: q.active,
      responses,
      correct: n(s.correct),
      difficulty: Math.round(difficulty * 1000) / 1000,
      discrimination,
      blankRate: responses ? n(s.blank) / responses : 0,
      medianTimeMs: s.med ?? 0,
      choiceCounts: Object.fromEntries(cc),
      flag: flagItem(difficulty, discrimination, responses),
      choices: q.choices.map((c) => ({ id: c.id, text: c.text, isCorrect: c.isCorrect, count: cc.get(c.id) ?? 0 })),
      otherVersionCount: answered - known,
    }];
  });

  // สรุปรายหมวด
  const byCat = new Map<string, { responses: number; correct: number; items: number }>();
  for (const it of items) {
    const k = it.category ?? "ไม่ระบุหมวด";
    const v = byCat.get(k) ?? { responses: 0, correct: 0, items: 0 };
    v.responses += it.responses;
    v.correct += it.correct;
    v.items += 1;
    byCat.set(k, v);
  }
  const categories = [...byCat.entries()]
    .map(([category, v]) => ({ category, items: v.items, rate: v.responses ? v.correct / v.responses : 0 }))
    .sort((a, b) => a.rate - b.rate);

  const unused = questions.filter((q) => q.active && !stats.some((s) => s.questionId === q.id)).length;
  return { items: items.sort((a, b) => a.difficulty - b.difficulty), categories, attemptCount, unused };
}

// ───────────────────────── ผู้สอบ ─────────────────────────

export async function getDemographics({ from, to, roundId }: Range) {
  const [byProvince, examinees] = await Promise.all([
    prisma.$queryRaw<{ province: string | null; people: bigint; attempts: bigint; passed: bigint; avg: number | null }[]>`
      SELECT e.province, COUNT(DISTINCT a."examineeId") people, COUNT(*) attempts,
             COUNT(DISTINCT a."examineeId") FILTER (WHERE a.passed) passed, AVG(a.percent)::float avg
      FROM "Attempt" a JOIN "Examinee" e ON e.id = a."examineeId"
      WHERE a."roundId" = ${roundId} AND a.status <> 'IN_PROGRESS' AND a."startedAt" BETWEEN ${from} AND ${to}
      GROUP BY e.province ORDER BY people DESC`,
    prisma.examinee.findMany({
      where: { attempts: { some: { roundId, startedAt: { gte: from, lte: to } } } },
      select: { birthYear: true, certificates: { where: { roundId }, select: { id: true } } },
    }),
  ]);
  const ages = new Map<string, { people: number; passed: number }>(AGE_GROUPS.map((g) => [g, { people: 0, passed: 0 }]));
  for (const e of examinees) {
    const g = ages.get(ageGroup(e.birthYear))!;
    g.people++;
    if (e.certificates.length) g.passed++;
  }
  return {
    provinces: byProvince.map((p) => ({
      province: p.province ?? "ไม่ระบุ",
      people: n(p.people),
      attempts: n(p.attempts),
      passed: n(p.passed),
      avg: p.avg,
    })),
    ages: [...ages.entries()].map(([group, v]) => ({ group, ...v })).filter((a) => a.people > 0 || a.group !== "ไม่ระบุ"),
  };
}

// ───────────────────────── เนื้อหา ─────────────────────────

export async function getContentEngagement({ from, to, roundId }: Range) {
  const [pages, views, videos, referrers, learnersVsPass] = await Promise.all([
    prisma.contentPage.findMany({ where: { OR: [{ roundId }, { roundId: null }] }, select: { id: true, title: true, slug: true, publishedBlocks: true } }),
    prisma.$queryRaw<{ pageId: string; views: bigint; sessions: bigint }[]>`
      SELECT meta->>'pageId' "pageId", COUNT(*) views, COUNT(DISTINCT "sessionId") sessions FROM "Event"
      WHERE type = 'CONTENT_VIEW' AND "createdAt" BETWEEN ${from} AND ${to} GROUP BY 1`,
    prisma.$queryRaw<{ pageId: string; blockId: string; videoId: string; percent: number; c: bigint }[]>`
      SELECT meta->>'pageId' "pageId", meta->>'blockId' "blockId", meta->>'videoId' "videoId", (meta->>'percent')::int percent, COUNT(DISTINCT "sessionId") c
      FROM "Event" WHERE type = 'VIDEO_PROGRESS' AND "createdAt" BETWEEN ${from} AND ${to} GROUP BY 1, 2, 3, 4`,
    prisma.$queryRaw<{ ref: string; c: bigint }[]>`
      SELECT COALESCE(NULLIF(meta->>'referrer', ''), '(เข้าตรง)') ref, COUNT(DISTINCT "sessionId") c FROM "Event"
      WHERE type = 'PAGE_VIEW' AND "createdAt" BETWEEN ${from} AND ${to} GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    // คนที่อ่านเนื้อหาก่อนสอบ vs ไม่อ่าน: อัตราผ่านต่างกันไหม
    prisma.$queryRaw<{ readFirst: boolean; attempts: bigint; passed: bigint }[]>`
      SELECT EXISTS (
               SELECT 1 FROM "Event" ev WHERE ev."examineeId" = a."examineeId" AND ev.type IN ('CONTENT_VIEW', 'VIDEO_PROGRESS') AND ev."createdAt" < a."startedAt"
             ) "readFirst",
             COUNT(*) attempts, COUNT(*) FILTER (WHERE a.passed) passed
      FROM "Attempt" a
      WHERE a."roundId" = ${roundId} AND a.status <> 'IN_PROGRESS' AND a."startedAt" BETWEEN ${from} AND ${to}
      GROUP BY 1`,
  ]);

  const viewMap = new Map(views.map((v) => [v.pageId, v]));
  const videoRows = new Map<string, { pageId: string; videoId: string; milestones: Record<number, number> }>();
  for (const v of videos) {
    const k = `${v.pageId}:${v.blockId}`;
    const row = videoRows.get(k) ?? { pageId: v.pageId, videoId: v.videoId, milestones: {} };
    row.milestones[v.percent] = n(v.c);
    videoRows.set(k, row);
  }
  const pageTitle = new Map(pages.map((p) => [p.id, p.title]));

  return {
    pages: pages
      .map((p) => ({ id: p.id, title: p.title, slug: p.slug, views: n(viewMap.get(p.id)?.views), sessions: n(viewMap.get(p.id)?.sessions) }))
      .sort((a, b) => b.views - a.views),
    videos: [...videoRows.values()].map((v) => ({ ...v, pageTitle: pageTitle.get(v.pageId) ?? "–" })),
    referrers: referrers.map((r) => ({ ref: r.ref, sessions: n(r.c) })),
    readVsPass: learnersVsPass.map((r) => ({
      readFirst: r.readFirst,
      attempts: n(r.attempts),
      passRate: n(r.attempts) ? n(r.passed) / n(r.attempts) : 0,
    })),
  };
}
