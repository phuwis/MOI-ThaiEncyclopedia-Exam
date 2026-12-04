/**
 * ให้ TypeScript รู้จักการ import ไฟล์ CSS แบบ side-effect (เช่น import "./globals.css")
 * จำเป็นเมื่อ editor ใช้ TypeScript รุ่นใหม่ที่เปิด noUncheckedSideEffectImports เป็นค่าเริ่มต้น
 */
declare module "*.css";
