// Server hanya boleh mengambil URL ekspor kalender dari host LMS yang diizinkan (cegah SSRF).
export const DEFAULT_LMS_HOSTS = ['lms.telkomuniversity.ac.id'];

export function checkFeedUrl(raw: string, hosts: string[] = DEFAULT_LMS_HOSTS): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const ok =
    url.protocol === 'https:' &&
    !url.port &&
    !url.username &&
    !url.password &&
    hosts.includes(url.hostname) &&
    url.pathname.endsWith('/calendar/export_execute.php');
  return ok ? url.href : null;
}
