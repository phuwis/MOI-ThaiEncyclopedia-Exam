/** ตัดทุกอย่างที่ไม่ใช่ตัวเลขออก */
export function normalizeCitizenId(input: string): string {
  return input.replace(/\D/g, "");
}

/** ตรวจเลขบัตรประชาชน 13 หลักด้วย check digit */
export function isValidCitizenId(input: string): boolean {
  const id = normalizeCitizenId(input);
  if (!/^\d{13}$/.test(id)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(id[i]) * (13 - i);
  const check = (11 - (sum % 11)) % 10;
  return check === Number(id[12]);
}

export function citizenIdLast4(input: string): string {
  return normalizeCitizenId(input).slice(-4);
}

/**
 * แสดงเลขบัตรแบบปิดบัง รูปแบบ 1-4-5-2-1 เปิดเฉพาะ 4 หลักท้าย
 * เช่น last4 = "1234" → "x-xxxx-xxxx1-23-4"
 */
export function maskCitizenId(last4: string): string {
  const d = last4.padStart(4, "x").slice(-4);
  return `x-xxxx-xxxx${d[0]}-${d[1]}${d[2]}-${d[3]}`;
}
