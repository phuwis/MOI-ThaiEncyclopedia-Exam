/**
 * แปลงข้อมูลจาก ThaID (OIDC claims) เป็นข้อมูลผู้สอบ
 *
 * ⚠️ ชื่อ claim ยังเป็นการคาดการณ์ — เมื่อได้เอกสารจากสำนักบริหารการทะเบียน
 * ให้แก้ที่ไฟล์นี้ไฟล์เดียว (ส่วนอื่นของระบบไม่ต้องแก้)
 */
export type ThaIdIdentity = {
  sub: string;
  pid: string;
  title: string | null;
  firstName: string;
  lastName: string;
  birthYear: number | null;
  province: string | null;
};

type Claims = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

function parseBirthYear(v: unknown): number | null {
  const s = str(v);
  if (!s) return null;
  const m = s.match(/(\d{4})/);
  if (!m) return null;
  const y = Number(m[1]);
  return y > 2400 ? y - 543 : y; // รองรับทั้ง พ.ศ. และ ค.ศ.
}

function parseProvince(address: unknown): string | null {
  if (address && typeof address === "object") {
    const a = address as Claims;
    const direct = str(a.province) ?? str(a.region);
    if (direct) return direct.replace(/^จังหวัด/, "");
    return parseProvince(a.formatted);
  }
  const s = str(address);
  if (!s) return null;
  if (s.includes("กรุงเทพ")) return "กรุงเทพมหานคร";
  const m = s.match(/(?:จังหวัด|จ\.)\s*([^\s,]+)/);
  return m?.[1] ?? null;
}

export function mapThaIdClaims(claims: Claims): ThaIdIdentity {
  const pid = str(claims.pid) ?? str(claims.citizen_id) ?? str(claims.national_id);
  if (!pid) throw new Error("ThaID ไม่ได้ส่งเลขประจำตัวประชาชน (pid) มา — ตรวจสอบ scope");

  const fullName = str(claims.name)?.split(/\s+/) ?? [];
  return {
    sub: str(claims.sub) ?? pid,
    pid,
    title: str(claims.title) ?? str(claims.title_th) ?? null,
    firstName: str(claims.given_name) ?? fullName[0] ?? "",
    lastName: str(claims.family_name) ?? fullName.slice(1).join(" "),
    birthYear: parseBirthYear(claims.birthdate),
    province: parseProvince(claims.address),
  };
}
