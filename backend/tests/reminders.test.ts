import { describe, expect, it } from 'vitest';
import { buildMessages, isPushEndpoint, pickReminders, sentKey } from '../supabase/functions/_shared/reminders.ts';

const now = new Date('2026-12-08T00:00:00Z');
const inHours = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();
const task = (id: string, hours: number, extra = {}) => ({ id, title: id, course: '', due_at: inHours(hours), ...extra });

describe('pickReminders', () => {
  it('mengingatkan hanya tugas yang sudah masuk jarak pengingat', () => {
    const picked = pickReminders([task('dekat', 20), task('jauh', 40)], [24, 3], new Set(), now);
    expect(picked.map((r) => [r.task.id, r.lead])).toEqual([['dekat', 24]]);
  });

  it('tugas mepet berbunyi sekali dan menandai semua jarak', () => {
    const [r] = pickReminders([task('a', 2)], [72, 24, 3], new Set(), now);
    expect(r.lead).toBe(3);
    expect(r.leads).toEqual([72, 24, 3]);
  });

  it('tidak mengulang, tetapi berbunyi lagi di jarak berikutnya atau bila deadline berubah', () => {
    const a = task('a', 20);
    const sent = new Set([sentKey('a', 24, a.due_at)]);
    expect(pickReminders([a], [24, 3], sent, now)).toHaveLength(0);
    expect(pickReminders([a], [24, 3], sent, new Date(now.getTime() + 18 * 3_600_000))).toHaveLength(1);
    expect(pickReminders([task('a', 22)], [24, 3], sent, now)).toHaveLength(1);
  });

  it('mengenali deadline yang sama walau format zonanya berbeda', () => {
    expect(sentKey('a', 3, '2026-12-08T10:00:00.000Z')).toBe(sentKey('a', 3, '2026-12-08T17:00:00+07:00'));
  });

  it('melewati tugas selesai, terlewat, dan tanpa deadline', () => {
    const tasks = [task('selesai', 2, { done: true }), task('lewat', -1), { ...task('x', 2), due_at: null }];
    expect(pickReminders(tasks, [24], new Set(), now)).toHaveLength(0);
  });
});

describe('buildMessages', () => {
  it('meringkas bila lebih dari tiga', () => {
    const picked = pickReminders([1, 2, 3, 4, 5].map((n) => task(`t${n}`, n)), [24], new Set(), now);
    const messages = buildMessages(picked, 'Asia/Jakarta');
    expect(messages).toHaveLength(1);
    expect(messages[0].title).toBe('5 tugas mendekati deadline');
    expect(messages[0].reminders).toHaveLength(5);
  });

  it('menulis jam dalam zona waktu pengguna', () => {
    const [m] = buildMessages(pickReminders([task('a', 10)], [24], new Set(), now), 'Asia/Jakarta');
    expect(m.body).toContain('17.00');
  });
});

describe('isPushEndpoint', () => {
  it.each([
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://web.push.apple.com/abc',
    'https://wns2-sg2p.notify.windows.com/w/?token=abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
  ])('menerima %s', (url) => expect(isPushEndpoint(url)).toBe(true));

  it.each([
    'http://fcm.googleapis.com/x',
    'https://fcm.googleapis.com.evil.example/x',
    'https://169.254.169.254/latest',
    'https://fcm.googleapis.com:8080/x',
  ])('menolak %s', (url) => expect(isPushEndpoint(url)).toBe(false));
});
