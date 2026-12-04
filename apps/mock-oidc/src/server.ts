/**
 * OIDC จำลองแทน ThaID (สำหรับพัฒนาเท่านั้น)
 *
 * - ใช้มาตรฐาน OpenID Connect เดียวกับ ThaID ฝั่งเว็บจึงเปลี่ยนไปใช้ของจริงได้ด้วยการเปลี่ยน env
 * - ชื่อ claim (pid, title, given_name, family_name, birthdate, address) เป็นการคาดการณ์
 *   ต้องยืนยันกับสำนักบริหารการทะเบียนอีกครั้ง แล้วแก้ที่ apps/web/lib/auth/thaid-profile.ts ที่เดียว
 * - หน้า login ให้เลือกผู้สอบสมมติ หรือกรอกเลขบัตรเองเพื่อสร้างคนใหม่
 */
import http from "node:http";
import { URL } from "node:url";
import Provider, { type Configuration, type KoaContextWithOIDC } from "oidc-provider";

const PORT = Number(process.env.MOCK_OIDC_PORT ?? 4000);
const ISSUER = process.env.OIDC_ISSUER?.startsWith("http://localhost") ? process.env.OIDC_ISSUER : `http://localhost:${PORT}`;
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

type Persona = {
  pid: string;
  title: string;
  given_name: string;
  family_name: string;
  birthdate: string;
  gender: "male" | "female";
  address: { formatted: string; province: string };
};

/** ผู้สอบสมมติ (เลขบัตรผ่าน checksum แต่ไม่ใช่ของคนจริง) */
const personas = new Map<string, Persona>(
  (
    [
      ["1101700230708", "นาย", "สมชาย", "ใจดี", "1985-04-12", "male", "กรุงเทพมหานคร"],
      ["3100600123450", "นาง", "สมศรี", "รักเรียน", "1972-11-02", "female", "เชียงใหม่"],
      ["1409901234560", "นางสาว", "มานี", "มีความรู้", "2001-07-21", "female", "ขอนแก่น"],
      ["1839900456786", "นาย", "ปิติ", "ศึกษาดี", "1995-01-30", "male", "ภูเก็ต"],
    ] as const
  ).map(([pid, title, given_name, family_name, birthdate, gender, province]) => [
    pid,
    {
      pid, title, given_name, family_name, birthdate, gender,
      address: { formatted: `ตำบลตัวอย่าง อำเภอตัวอย่าง จังหวัด${province}`, province },
    },
  ]),
);

function checksumOk(id: string) {
  if (!/^\d{13}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(id[i]) * (13 - i);
  return (11 - (sum % 11)) % 10 === Number(id[12]);
}

const configuration: Configuration = {
  clients: [
    {
      client_id: process.env.OIDC_CLIENT_ID ?? "online-exam-dev",
      client_secret: process.env.OIDC_CLIENT_SECRET ?? "dev-secret-change-me",
      redirect_uris: [`${APP_URL}/api/auth/callback/thaid`],
      post_logout_redirect_uris: [APP_URL],
      grant_types: ["authorization_code"],
      response_types: ["code"],
    },
  ],
  // scope → claims (จำลองแบบ ThaID ที่ขอข้อมูลทีละ scope)
  claims: {
    openid: ["sub"],
    pid: ["pid"],
    title: ["title"],
    given_name: ["given_name"],
    family_name: ["family_name"],
    birthdate: ["birthdate"],
    gender: ["gender"],
    address: ["address"],
  },
  scopes: ["openid", "pid", "title", "given_name", "family_name", "birthdate", "gender", "address"],
  // ใส่ claims ลงใน id_token เลย (Auth.js อ่านจาก id_token)
  conformIdTokenClaims: false,
  pkce: { required: () => false },
  features: { devInteractions: { enabled: false } },
  cookies: { keys: ["mock-oidc-dev-only-key"] },
  ttl: { Session: 60 * 60, Interaction: 10 * 60, Grant: 60 * 60 },
  interactions: { url: (_ctx, interaction) => `/interaction/${interaction.uid}` },
  async findAccount(_ctx, id) {
    const p = personas.get(id);
    if (!p) return undefined;
    return {
      accountId: id,
      async claims() {
        return { sub: `mock-${p.pid}`, ...p };
      },
    };
  },
  // ข้ามหน้าขอความยินยอม (first-party)
  async loadExistingGrant(ctx: KoaContextWithOIDC) {
    const { client, session, params } = ctx.oidc;
    if (!client || !session?.accountId) return undefined;
    const grantId = ctx.oidc.result?.consent?.grantId ?? session.grantIdFor(client.clientId);
    if (grantId) {
      const existing = await ctx.oidc.provider.Grant.find(grantId);
      if (existing) return existing;
    }
    const grant = new ctx.oidc.provider.Grant({ clientId: client.clientId, accountId: session.accountId });
    grant.addOIDCScope(String(params?.scope ?? "openid"));
    await grant.save();
    return grant;
  },
};

const provider = new Provider(ISSUER!, configuration);

const page = (body: string) => `<!doctype html><html lang="th"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ThaID (จำลอง)</title>
<style>
body{font-family:system-ui,"Noto Sans Thai",sans-serif;background:#f2f4f8;margin:0;padding:24px;color:#1b2440}
.box{max-width:460px;margin:0 auto;background:#fff;border-radius:16px;padding:24px;box-shadow:0 4px 24px #0001}
h1{font-size:20px;margin:0 0 4px}.warn{background:#fff4d6;color:#7a5200;padding:8px 12px;border-radius:8px;font-size:13px;margin:12px 0}
button{width:100%;text-align:left;border:1px solid #d6dbe6;background:#fff;border-radius:10px;padding:12px;margin:6px 0;cursor:pointer;font:inherit}
button:hover{border-color:#2a4bd7;background:#f5f7ff}small{color:#667}input{width:100%;box-sizing:border-box;padding:10px;border:1px solid #d6dbe6;border-radius:8px;margin:4px 0;font:inherit}
.primary{background:#2a4bd7;color:#fff;text-align:center;border:0}details{margin-top:16px}
</style></head><body><div class="box">${body}</div></body></html>`;

function readBody(req: http.IncomingMessage): Promise<URLSearchParams> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(new URLSearchParams(data)));
    req.on("error", reject);
  });
}

const callback = provider.callback();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", ISSUER);
  const m = url.pathname.match(/^\/interaction\/([^/]+)(\/login)?$/);
  if (!m) return callback(req, res);

  try {
    const details = await provider.interactionDetails(req, res);
    if (req.method === "GET") {
      const list = [...personas.values()]
        .map(
          (p) => `<form method="post" action="/interaction/${details.uid}/login">
<input type="hidden" name="pid" value="${p.pid}">
<button>${p.title}${p.given_name} ${p.family_name}<br><small>${p.pid} · ${p.address.province}</small></button></form>`,
        )
        .join("");
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end(
        page(`<h1>เข้าสู่ระบบด้วย ThaID (จำลอง)</h1>
<div class="warn">ระบบจำลองสำหรับนักพัฒนา — ของจริงผู้ใช้จะสแกน QR ด้วยแอป ThaID</div>
${list}
<details><summary>สร้างผู้สอบใหม่</summary>
<form method="post" action="/interaction/${details.uid}/login">
<input name="pid" placeholder="เลขบัตรประชาชน 13 หลัก" required pattern="\\d{13}">
<input name="title" placeholder="คำนำหน้า" value="นาย"><input name="given_name" placeholder="ชื่อ" required>
<input name="family_name" placeholder="นามสกุล" required><input name="province" placeholder="จังหวัด" value="นนทบุรี">
<input name="birthdate" type="date" value="1990-01-01"><button class="primary">เข้าสู่ระบบ</button></form></details>`),
      );
      return;
    }

    if (req.method === "POST" && m[2]) {
      const body = await readBody(req);
      const pid = body.get("pid") ?? "";
      if (!personas.has(pid)) {
        if (!checksumOk(pid)) {
          res.statusCode = 400;
          res.setHeader("content-type", "text/html; charset=utf-8");
          res.end(page(`<h1>เลขบัตรไม่ถูกต้อง</h1><p>ตรวจ check digit ไม่ผ่าน</p><a href="/interaction/${details.uid}">กลับ</a>`));
          return;
        }
        const province = body.get("province") || "นนทบุรี";
        personas.set(pid, {
          pid,
          title: body.get("title") ?? "",
          given_name: body.get("given_name") ?? "",
          family_name: body.get("family_name") ?? "",
          birthdate: body.get("birthdate") || "1990-01-01",
          gender: "male",
          address: { formatted: `จังหวัด${province}`, province },
        });
      }
      await provider.interactionFinished(req, res, { login: { accountId: pid } }, { mergeWithLastSubmission: false });
      return;
    }
    res.statusCode = 405;
    res.end();
  } catch (err) {
    console.error(err);
    res.statusCode = 500;
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(page(`<h1>เกิดข้อผิดพลาด</h1><p>${String((err as Error).message)}</p><a href="${APP_URL}">กลับหน้าเว็บ</a>`));
  }
});

server.listen(PORT, () => {
  console.log(`🪪 mock ThaID (OIDC) พร้อมที่ ${ISSUER}/.well-known/openid-configuration`);
});
