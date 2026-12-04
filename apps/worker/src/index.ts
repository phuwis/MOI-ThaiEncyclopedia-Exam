/**
 * Worker
 * - มี REDIS_URL: ใช้ BullMQ (รันหลาย instance ได้ งานไม่ซ้ำกัน)
 * - ไม่มี REDIS_URL: ใช้ตัวจับเวลาในโปรเซส (เหมาะกับเครื่องเดียว / ช่วงพัฒนา)
 */
import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import { prisma } from "@exam/db";
import { JOBS, type JobName } from "./jobs";

const QUEUE = "exam-maintenance";

async function withBullMQ(url: string) {
  const connection = new Redis(url, { maxRetriesPerRequest: null });
  const queue = new Queue(QUEUE, { connection });
  for (const [name, job] of Object.entries(JOBS)) {
    await queue.upsertJobScheduler(name, { every: job.every }, { name, opts: { removeOnComplete: 100, removeOnFail: 500 } });
  }
  const worker = new Worker(
    QUEUE,
    async (job) => {
      const def = JOBS[job.name as JobName];
      if (!def) throw new Error(`ไม่รู้จักงาน ${job.name}`);
      return def.run();
    },
    { connection, concurrency: 1 },
  );
  worker.on("failed", (job, err) => console.error(`[${job?.name}] ล้มเหลว`, err));
  console.log(`⚙️  worker (BullMQ) พร้อม: ${Object.keys(JOBS).join(", ")}`);
  return async () => {
    await worker.close();
    await queue.close();
    connection.disconnect();
  };
}

function withTimers() {
  const timers = Object.entries(JOBS).map(([name, job]) => {
    const tick = () => job.run().catch((e) => console.error(`[${name}] ล้มเหลว`, e));
    void tick();
    return setInterval(tick, job.every);
  });
  console.log(`⚙️  worker (ไม่มี Redis — ใช้ตัวจับเวลาในโปรเซส) พร้อม: ${Object.keys(JOBS).join(", ")}`);
  return async () => timers.forEach(clearInterval);
}

const stop = process.env.REDIS_URL ? await withBullMQ(process.env.REDIS_URL) : withTimers();

for (const sig of ["SIGINT", "SIGTERM"] as const) {
  process.on(sig, async () => {
    await stop();
    await prisma.$disconnect();
    process.exit(0);
  });
}
