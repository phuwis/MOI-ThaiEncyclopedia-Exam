/** แปลงเวลาไทย (UTC+7) ↔ <input type="datetime-local"> */
const OFFSET_MS = 7 * 60 * 60 * 1000;

export function toLocalInput(d: Date): string {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 16);
}

export function fromLocalInput(s: string): Date {
  return new Date(`${s}:00+07:00`);
}
