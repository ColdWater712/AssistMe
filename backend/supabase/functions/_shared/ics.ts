// Parser kalender iCalendar untuk ekspor Moodle. Dipakai browser dan Edge Function.

export interface LmsItem {
  uid: string;
  title: string;
  course: string;
  dueAt: string;
}

const unescapeText = (v: string) =>
  v.replace(/\\([\;,nN])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c));

// Moodle menulis waktu UTC (akhiran Z). Waktu tanpa zona dianggap WIB.
function parseDate(value: string): string | null {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = '23', mi = '59', s = '00', z] = m;
  const date = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}${z ? 'Z' : '+07:00'}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// Event "dibuka" bukan deadline.
const OPENING = /\s+(opens|dibuka)$/i;
const SUFFIX = /\s+(is due|closes|should be completed|akan jatuh tempo|jatuh tempo|ditutup)$/i;

export function parseIcs(text: string): LmsItem[] {
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Bukan file kalender iCalendar.');

  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const items: LmsItem[] = [];
  let event: Record<string, string> | null = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') event = {};
    else if (line === 'END:VEVENT') {
      if (event) {
        const summary = unescapeText(event.SUMMARY ?? '').trim();
        const dueAt = parseDate(event.DTEND ?? event.DTSTART ?? '');
        if (event.UID && summary && dueAt && !OPENING.test(summary)) {
          items.push({
            uid: event.UID,
            title: summary.replace(SUFFIX, '').slice(0, 300),
            course: unescapeText(event.CATEGORIES ?? '').trim().slice(0, 200),
            dueAt,
          });
        }
      }
      event = null;
    } else if (event) {
      const colon = line.indexOf(':');
      if (colon > 0) event[line.slice(0, colon).split(';')[0].toUpperCase()] = line.slice(colon + 1);
    }
  }
  return items;
}
