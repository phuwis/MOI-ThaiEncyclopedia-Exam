/** อ่านค่า env ที่จำเป็น — throw ตั้งแต่ตอนเรียกใช้ถ้าไม่ได้ตั้ง */
function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`ยังไม่ได้ตั้งค่า ${name} ใน .env`);
  return v;
}

export const env = {
  get appUrl() {
    return process.env.APP_URL ?? "http://localhost:3000";
  },
  get pidPepper() {
    return required("PID_PEPPER");
  },
  get storageDir() {
    return process.env.STORAGE_DIR ?? "./storage";
  },
  oidc: {
    get issuer() {
      return required("OIDC_ISSUER");
    },
    get clientId() {
      return required("OIDC_CLIENT_ID");
    },
    get clientSecret() {
      return required("OIDC_CLIENT_SECRET");
    },
    get scope() {
      return process.env.OIDC_SCOPE ?? "openid pid title given_name family_name birthdate address";
    },
    get name() {
      return process.env.OIDC_PROVIDER_NAME ?? "ThaID";
    },
  },
};
