// Pengingat deadline di sisi aplikasi.
// Dengan Supabase + kunci VAPID: push dari server, muncul walau aplikasi ditutup.
// Tanpa itu: aplikasi sendiri yang memeriksa, hanya selama terbuka.
import { reactive, watch } from 'vue';
import { invoke, now, state } from './store';
import { supabase } from './supabase';
import { buildMessages, DEFAULT_LEADS, pickReminders, sentKey } from '../../../backend/supabase/functions/_shared/reminders.ts';

const PREFS = 'assistme:reminders';
const SENT = 'assistme:reminders-sent';
const vapidKey: string | undefined = import.meta.env.VITE_VAPID_PUBLIC_KEY;

const supported = 'Notification' in window;
export const usesPush = !!supabase && !!vapidKey && 'serviceWorker' in navigator && 'PushManager' in window;

// iPhone dan iPad hanya memberi notifikasi pada aplikasi yang dipasang di Layar Utama.
export const needsInstall =
  /iPhone|iPad|iPod/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

const saved = read(PREFS, { enabled: false, leads: DEFAULT_LEADS });

export const reminders = reactive({
  permission: (supported ? Notification.permission : 'unsupported') as NotificationPermission | 'unsupported',
  enabled: !!saved.enabled,
  leads: Array.isArray(saved.leads) ? (saved.leads as number[]) : DEFAULT_LEADS,
});

const persist = () => localStorage.setItem(PREFS, JSON.stringify({ enabled: reminders.enabled, leads: reminders.leads }));

async function registration() {
  const reg = await navigator.serviceWorker?.getRegistration();
  if (!reg) throw new Error('Notifikasi push hanya aktif pada aplikasi yang sudah di-build dan dipasang online.');
  return navigator.serviceWorker.ready;
}

async function saveSubscription(sub: PushSubscription) {
  const { keys } = sub.toJSON();
  const { error } = await supabase!.from('push_subscriptions').upsert({
    endpoint: sub.endpoint,
    p256dh: keys!.p256dh,
    auth: keys!.auth,
    lead_hours: reminders.leads,
    time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  if (error) throw new Error(error.message);
}

export async function enableReminders() {
  if (!supported) throw new Error('Browser ini tidak mendukung notifikasi.');
  reminders.permission = await Notification.requestPermission();
  if (reminders.permission !== 'granted') throw new Error('Izin notifikasi belum diberikan.');
  if (usesPush) {
    const reg = await registration();
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKey }));
    await saveSubscription(sub);
  }
  reminders.enabled = true;
  persist();
  if (!usesPush) await checkLocal();
}

export async function disableReminders() {
  reminders.enabled = false;
  persist();
  if (!usesPush) return;
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  if (!sub) return;
  await supabase!.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

export async function setLeads(leads: number[]) {
  reminders.leads = leads;
  persist();
  if (!reminders.enabled) return;
  if (!usesPush) return checkLocal();
  const sub = await (await registration()).pushManager.getSubscription();
  if (sub) await saveSubscription(sub);
}

async function show(title: string, body: string, tag: string) {
  const options = { body, tag, icon: '/icon-192.png', data: { url: '/tugas' } };
  const reg = await navigator.serviceWorker?.getRegistration();
  // Chrome Android hanya mengizinkan notifikasi lewat service worker.
  if (reg) await reg.showNotification(title, options);
  else new Notification(title, options);
}

export async function testReminder() {
  if (usesPush) await invoke('send-reminders', {});
  else await show('Notifikasi aktif', 'Pengingat deadline akan muncul seperti ini.', 'uji');
}

let checking = false;

async function checkLocal() {
  if (usesPush || checking || !state.ready || !reminders.enabled) return;
  if (!supported || Notification.permission !== 'granted') return;
  checking = true;
  try {
    const sent = new Set(read<string[]>(SENT, []));
    const picked = pickReminders(state.tasks, reminders.leads, sent, new Date());
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    for (const message of buildMessages(picked, zone)) {
      await show(message.title, message.body, message.tag);
      for (const r of message.reminders) for (const lead of r.leads) sent.add(sentKey(r.task.id, lead, r.task.due_at!));
    }
    // Buang catatan untuk deadline yang sudah lewat agar tidak menumpuk.
    localStorage.setItem(SENT, JSON.stringify([...sent].filter((k) => Number(k.split('|')[2]) > Date.now())));
  } catch (e) {
    console.error(e);
  } finally {
    checking = false;
  }
}

/** Dipanggil sekali saat aplikasi mulai. */
export function startReminders() {
  watch([now, () => state.ready, () => state.tasks], checkLocal, { deep: true });
}
