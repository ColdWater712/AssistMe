const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export const isoDay = (date: Date) => ((date.getDay() + 6) % 7) + 1;

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const addDays = (date: Date, n: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

const dayDiff = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);

export type Urgency = 'late' | 'urgent' | 'soon' | 'later' | 'none';

export function urgency(due: string | null, now: Date): Urgency {
  if (!due) return 'none';
  const left = new Date(due).getTime() - now.getTime();
  if (left < 0) return 'late';
  if (left < DAY) return 'urgent';
  if (left < 3 * DAY) return 'soon';
  return 'later';
}

export function timeLeft(due: string, now: Date): string {
  const ms = new Date(due).getTime() - now.getTime();
  const abs = Math.abs(ms);
  const amount =
    abs < HOUR
      ? `${Math.max(1, Math.floor(abs / 60_000))} menit`
      : abs < DAY
        ? `${Math.floor(abs / HOUR)} jam`
        : `${Math.floor(abs / DAY)} hari`;
  return ms < 0 ? `Lewat ${amount}` : `${amount} lagi`;
}

const clock = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
const short = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
export const longDate = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });

export function dueLabel(due: string, now: Date): string {
  const date = new Date(due);
  const diff = dayDiff(now, date);
  const day = diff === 0 ? 'Hari ini' : diff === 1 ? 'Besok' : diff === -1 ? 'Kemarin' : short.format(date);
  return `${day}, ${clock.format(date)}`;
}

/** Nilai untuk <input type="datetime-local"> dalam waktu perangkat. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
