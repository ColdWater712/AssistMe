import { describe, expect, it } from 'vitest';
import { parseIcs } from '../supabase/functions/_shared/ics.ts';
import { checkFeedUrl } from '../supabase/functions/_shared/feed-url.ts';

const calendar = (...events: string[]) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', ...events, 'END:VCALENDAR'].join('\r\n');

const event = (uid: string, summary: string, end = '20261210T165900Z') =>
  ['BEGIN:VEVENT', `UID:${uid}`, `SUMMARY:${summary}`, `DTSTART:${end}`, `DTEND:${end}`, 'CATEGORIES:IF-46-01', 'END:VEVENT'].join('\r\n');

describe('parseIcs', () => {
  it('membaca tugas Moodle dan membuang akhiran "is due"', () => {
    expect(parseIcs(calendar(event('1@lms', 'Tugas Besar is due')))).toEqual([
      { uid: '1@lms', title: 'Tugas Besar', course: 'IF-46-01', dueAt: '2026-12-10T16:59:00.000Z' },
    ]);
  });

  it('menyambung baris terlipat dan membuka escape', () => {
    const text = calendar(event('2@lms', 'Laporan\\, bab 1 dan\r\n  bab 2'));
    expect(parseIcs(text)[0].title).toBe('Laporan, bab 1 dan bab 2');
  });

  it('melewati event kuis yang baru dibuka', () => {
    expect(parseIcs(calendar(event('3@lms', 'Kuis 2 opens'), event('4@lms', 'Kuis 2 closes')))).toHaveLength(1);
  });

  it('menolak isi yang bukan kalender', () => {
    expect(() => parseIcs('<html>Login</html>')).toThrow();
  });
});

describe('checkFeedUrl', () => {
  it('menerima URL ekspor LMS', () => {
    const url = 'https://lms.telkomuniversity.ac.id/calendar/export_execute.php?userid=1&authtoken=abc';
    expect(checkFeedUrl(url)).toBe(url);
  });

  it.each([
    'http://lms.telkomuniversity.ac.id/calendar/export_execute.php',
    'https://evil.example/calendar/export_execute.php',
    'https://lms.telkomuniversity.ac.id@evil.example/calendar/export_execute.php',
    'https://lms.telkomuniversity.ac.id:8443/calendar/export_execute.php',
    'https://lms.telkomuniversity.ac.id/login/index.php',
    'bukan url',
  ])('menolak %s', (url) => {
    expect(checkFeedUrl(url)).toBeNull();
  });
});
