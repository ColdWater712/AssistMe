import { adminClient, json, serve, userId } from '../_shared/http.ts';
import { checkFeedUrl, DEFAULT_LMS_HOSTS } from '../_shared/feed-url.ts';
import { parseIcs } from '../_shared/ics.ts';

const MAX_BYTES = 2_000_000;

/** Kesalahan yang pesannya aman ditampilkan ke pengguna (tanpa URL atau token). */
class FeedError extends Error {}

async function download(url: string): Promise<string> {
  // redirect manual: pengalihan tidak boleh membawa server ke host lain.
  const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(15_000) });
  if (res.status !== 200 || !res.body) {
    await res.body?.cancel();
    throw new FeedError(`LMS menolak permintaan (status ${res.status}). Ambil ulang URL kalender.`);
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new FeedError('Kalender terlalu besar.');
    chunks.push(chunk);
  }
  return await new Blob(chunks as BlobPart[]).text();
}

async function syncOne(db: ReturnType<typeof adminClient>, feed: { user_id: string; url: string }) {
  try {
    const hosts = Deno.env.get('ALLOWED_LMS_HOSTS')?.split(',') ?? DEFAULT_LMS_HOSTS;
    const url = checkFeedUrl(feed.url, hosts);
    if (!url) throw new FeedError('URL kalender tidak valid.');

    const text = await download(url);
    if (!text.includes('BEGIN:VCALENDAR')) {
      throw new FeedError('LMS tidak mengirim kalender. Ambil ulang URL kalender.');
    }
    // Satu UID satu baris; upsert gagal bila UID ganda.
    const items = [...new Map(parseIcs(text).map((i) => [i.uid, i])).values()];

    if (items.length) {
      // Hanya kolom milik LMS; done, priority, dan notes tidak tersentuh.
      const { error } = await db.from('tasks').upsert(
        items.map((i) => ({
          user_id: feed.user_id,
          source: 'lms',
          source_uid: i.uid,
          title: i.title,
          course: i.course,
          due_at: i.dueAt,
        })),
        { onConflict: 'user_id,source_uid' },
      );
      if (error) throw error;
    }
    await db.from('lms_feeds')
      .update({ last_synced_at: new Date().toISOString(), last_error: null })
      .eq('user_id', feed.user_id);
    return null;
  } catch (e) {
    if (!(e instanceof FeedError)) console.error('sync gagal', e instanceof Error ? e.name : e);
    const message = e instanceof FeedError ? e.message : 'Sinkronisasi gagal. Coba lagi nanti.';
    await db.from('lms_feeds').update({ last_error: message }).eq('user_id', feed.user_id);
    return message;
  }
}

serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET');
  const fromCron = !!secret && req.headers.get('x-cron-secret') === secret;
  const user = fromCron ? null : await userId(req);
  if (!fromCron && !user) return json({ error: 'Perlu login.' }, 401);

  const db = adminClient();
  let query = db.from('lms_feeds').select('user_id,url');
  if (user) query = query.eq('user_id', user);
  const { data: feeds, error } = await query;
  if (error) throw error;

  const failures: string[] = [];
  for (const feed of feeds) {
    const failure = await syncOne(db, feed);
    if (failure) failures.push(failure);
  }
  if (user && failures.length) return json({ error: failures[0] }, 502);
  return json({ synced: feeds.length - failures.length, failed: failures.length });
});
