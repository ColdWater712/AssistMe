// Cloudflare Worker: sinkronkan LMS lalu kirim pengingat, secara berkala.
export default {
  async scheduled(_event, env) {
    const failed = [];
    // Berurutan: tugas baru dari LMS ikut diperiksa pengingatnya di putaran yang sama.
    for (const name of ['sync-lms', 'send-reminders']) {
      try {
        const res = await fetch(`${env.FUNCTIONS_URL}/${name}`, {
          method: 'POST',
          headers: { 'x-cron-secret': env.CRON_SECRET },
        });
        console.log(name, res.status, await res.text());
        if (!res.ok) failed.push(`${name} ${res.status}`);
      } catch (e) {
        failed.push(`${name} ${e.message}`);
      }
    }
    // Lempar error agar tercatat gagal di dashboard Cloudflare.
    if (failed.length) throw new Error(failed.join(', '));
  },
};
