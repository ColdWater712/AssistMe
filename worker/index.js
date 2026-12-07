// Cloudflare Worker: memicu sinkronisasi LMS secara berkala.
export default {
  async scheduled(_event, env) {
    const res = await fetch(env.SYNC_URL, { method: 'POST', headers: { 'x-cron-secret': env.CRON_SECRET } });
    // Lempar error agar tercatat gagal di dashboard Cloudflare.
    if (!res.ok) throw new Error(`sync-lms membalas ${res.status}`);
    console.log(await res.text());
  },
};
