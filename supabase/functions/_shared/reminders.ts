// Aturan pengingat deadline. Dipakai browser (mode contoh) dan Edge Function (push).

export const LEAD_OPTIONS = [
  { hours: 72, label: '3 hari sebelum' },
  { hours: 24, label: '1 hari sebelum' },
  { hours: 3, label: '3 jam sebelum' },
];
export const DEFAULT_LEADS = [24, 3];

export interface DueTask {
  id: string;
  title: string;
  course: string;
  due_at: string | null;
  done?: boolean;
}

export interface Reminder {
  task: DueTask;
  lead: number;
  /** Semua jarak yang tercakup oleh pengingat ini, untuk dicatat sebagai terkirim. */
  leads: number[];
}

/** Deadline ikut dalam kunci: bila dosen mengubahnya, pengingat dikirim lagi. */
export const sentKey = (taskId: string, lead: number, dueAt: string) => `${taskId}|${lead}|${Date.parse(dueAt)}`;

export function pickReminders(tasks: DueTask[], leads: number[], sent: Set<string>, now: Date): Reminder[] {
  const result: Reminder[] = [];
  for (const task of tasks) {
    if (task.done || !task.due_at) continue;
    const left = Date.parse(task.due_at) - now.getTime();
    if (left <= 0) continue;
    const due = leads.filter((h) => left <= h * 3_600_000);
    if (!due.length) continue;
    // Hanya jarak terdekat yang dikirim, agar tugas baru yang mepet tidak berbunyi beruntun.
    const lead = Math.min(...due);
    if (!sent.has(sentKey(task.id, lead, task.due_at))) result.push({ task, lead, leads: due });
  }
  return result.sort((a, b) => Date.parse(a.task.due_at!) - Date.parse(b.task.due_at!));
}

export interface Message {
  title: string;
  body: string;
  tag: string;
  url: string;
  /** Pengingat yang diwakili pesan ini. */
  reminders: Reminder[];
}

export function buildMessages(reminders: Reminder[], timeZone: string): Message[] {
  const options: Intl.DateTimeFormatOptions = { weekday: 'long', hour: '2-digit', minute: '2-digit' };
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat('id-ID', { ...options, timeZone });
  } catch {
    format = new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'Asia/Jakarta' });
  }
  // Banyak sekaligus (misalnya baru diaktifkan): satu ringkasan saja.
  if (reminders.length > 3) {
    const names = reminders.slice(0, 3).map((r) => r.task.title).join(', ');
    return [{
      title: `${reminders.length} tugas mendekati deadline`,
      body: `${names}, dan ${reminders.length - 3} lainnya`,
      tag: 'ringkasan',
      url: '/tugas',
      reminders,
    }];
  }
  return reminders.map((r) => ({
    title: r.task.title,
    body: [r.task.course, `Jatuh tempo ${format.format(new Date(r.task.due_at!))}`].filter(Boolean).join(' · '),
    tag: r.task.id,
    url: '/tugas',
    reminders: [r],
  }));
}

/** Server hanya boleh mengirim ke layanan push resmi browser (cegah SSRF). */
export function isPushEndpoint(raw: string): boolean {
  try {
    const url = new URL(raw);
    return (
      url.protocol === 'https:' &&
      !url.port &&
      !url.username &&
      (url.hostname === 'fcm.googleapis.com' ||
        url.hostname === 'updates.push.services.mozilla.com' ||
        url.hostname.endsWith('.push.apple.com') ||
        url.hostname.endsWith('.notify.windows.com'))
    );
  } catch {
    return false;
  }
}
