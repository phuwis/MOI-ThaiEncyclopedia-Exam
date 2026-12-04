/**
 * สคริปต์ตั้งธีมก่อนหน้าเว็บแสดง (ใส่ใน <head> ของ root layout) — กันหน้ากระพริบตอนใช้โหมดมืด
 * ธีมเก็บใน localStorage และตั้งเป็น data-theme บน <html>
 * เพิ่ม class "js" ด้วย: เอฟเฟกต์ Reveal จะซ่อนเนื้อหาก่อนปรากฏเฉพาะเมื่อมี JS (ไม่มี JS = เห็นทุกอย่างตามปกติ)
 * โหมดมืดมีผลเฉพาะส่วนที่อยู่ใน .site-theme (หน้าผู้สอบ) — หลังบ้านและเกียรติบัตรเป็นสีสว่างเสมอ
 */
export const THEME_STORAGE_KEY = "theme";

export const THEME_INIT_SCRIPT = `document.documentElement.classList.add("js");try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){}`;
