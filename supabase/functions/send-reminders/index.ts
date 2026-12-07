import * as webpush from 'npm:web-push@4.0.0';
import { adminClient, json, serve, userId } from '../_shared/http.ts';
import { buildMessages, isPushEndpoint, type Message, pickReminders, sentKey } from '../_shared/reminders.ts';

interface Subscription {
  endpoint: string;
  user_id: string;
  p256dh: string;
  auth: string;
  lead_hours: number[];
  time_zone: string;
}

interface Vapid {
  subject: string;
  publicKey: string;
  privateKey: string;
}

/** 'ok', 'gone' (langganan mati), atau 'failed' (coba lagi di putaran berikutnya). */
async function push(vapid: Vapid, sub: Subscription, message: Omit<Message, 'reminders'>, ttl: number) {
  if (!isPushEndpoint(sub.endpoint)) return 'gone';
  try {
    const { title, body, tag, url } = message;
    const details = webpush.generateRequestDetails(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify({ title, body, tag, url }),
      { vapidDetails: vapid, TTL: ttl, urgency: 'high' },
    );
    const headers = new Headers(details.headers as Record<string, string>);
    headers.delete('Content-Length'); // diisi sendiri oleh fetch
    const res = await fetch(details.endpoint, {
      method: details.method,
      headers,
      body: details.body as unknown as BodyInit,
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    });
    await res.body?.cancel();
    if (res.status === 404 || res.status === 410) return 'gone';
    if (res.ok) return 'ok';
    console.error('push ditolak', new URL(sub.endpoint).hostname, res.status);
  } catch (e) {
    console.error('push gagal', e instanceof Error ? e.message : e);
  }
  return 'failed';
}

async function remind(db: ReturnType<typeof adminClient>, vapid: Vapid, sub: Subscription, now: Date) {
  const horizon = new Date(now.getTime() + Math.max(0, ...sub.lead_hours) * 3_600_000);
  const tasks = await db.from('tasks').select('id,title,course,due_at').eq('user_id', sub.user_id)
    .eq('done', false).gt('due_at', now.toISOString()).lte('due_at', horizon.toISOString())
    .order('due_at').limit(50);
  if (tasks.error) throw tasks.error;
  if (!tasks.data.length) return 0;

  const log = await db.from('reminder_log').select('task_id,lead_hours,due_at')
    .eq('endpoint', sub.endpoint).in('task_id', tasks.data.map((t) => t.id));
  if (log.error) throw log.error;
  const sent = new Set(log.data.map((r) => sentKey(r.task_id, r.lead_hours, r.due_at)));

  let count = 0;
  for (const message of buildMessages(pickReminders(tasks.data, sub.lead_hours, sent, now), sub.time_zone)) {
    // Pengingat tidak perlu sampai setelah deadline lewat (HP sedang mati).
    const untilDue = (Date.parse(message.reminders[0].task.due_at!) - now.getTime()) / 1000;
    const result = await push(vapid, sub, message, Math.floor(Math.min(86_400, Math.max(60, untilDue))));
    if (result === 'gone') {
      await db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      break;
    }
    if (result === 'failed') continue;
    const { error } = await db.from('reminder_log').upsert(
      message.reminders.flatMap((r) =>
        r.leads.map((lead) => ({ endpoint: sub.endpoint, task_id: r.task.id, lead_hours: lead, due_at: r.task.due_at! }))
      ),
      { ignoreDuplicates: true },
    );
    if (error) throw error;
    count++;
  }
  return count;
}

serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET');
  const fromCron = !!secret && req.headers.get('x-cron-secret') === secret;
  const user = fromCron ? null : await userId(req);
  if (!fromCron && !user) return json({ error: 'Perlu login.' }, 401);

  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const subject = Deno.env.get('VAPID_SUBJECT');
  if (!publicKey || !privateKey || !subject) {
    // Notifikasi memang opsional; jangan membuat cron tercatat gagal.
    return fromCron ? json({ skipped: true }) : json({ error: 'Kunci VAPID belum dipasang di Supabase.' }, 503);
  }
  const vapid = { publicKey, privateKey, subject };

  const db = adminClient();
  let query = db.from('push_subscriptions').select('*');
  if (user) query = query.eq('user_id', user);
  const { data: subs, error } = await query;
  if (error) throw error;

  // Dipanggil pengguna: kirim notifikasi uji ke perangkatnya sendiri.
  if (user) {
    const test = { title: 'Notifikasi aktif', body: 'Pengingat deadline akan muncul seperti ini.', tag: 'uji', url: '/pengaturan' };
    let delivered = 0;
    for (const sub of subs as Subscription[]) if (await push(vapid, sub, test, 60) === 'ok') delivered++;
    return delivered ? json({ delivered }) : json({ error: 'Notifikasi uji tidak terkirim. Matikan lalu aktifkan lagi.' }, 502);
  }

  const now = new Date();
  let sent = 0;
  for (const sub of subs as Subscription[]) sent += await remind(db, vapid, sub, now);
  return json({ sent });
});
