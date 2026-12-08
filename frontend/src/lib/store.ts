import { reactive, ref } from 'vue';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { sampleBlocks, sampleTasks } from './sample';
import type { Block, Feed, Task } from './types';
import type { LmsItem } from '../../../backend/supabase/functions/_shared/ics.ts';
import { checkFeedUrl } from '../../../backend/supabase/functions/_shared/feed-url.ts';

export const isDemo = !supabase;
const KEY = 'assistme:v1';

export const now = ref(new Date());
setInterval(() => (now.value = new Date()), 60_000);

export const state = reactive({
  ready: false,
  session: null as Session | null,
  tasks: [] as Task[],
  blocks: [] as Block[],
  feed: null as Feed | null,
  error: '',
});

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Jalankan perubahan; bila gagal muat ulang data asli lalu tampilkan pesannya. */
async function guard(work: () => Promise<void>): Promise<boolean> {
  state.error = '';
  try {
    await work();
    return true;
  } catch (e) {
    if (supabase) await load().catch(() => {});
    state.error = `Gagal menyimpan atau memuat data: ${message(e)}`;
    return false;
  }
}

function check(result: { error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
}

function persist() {
  if (isDemo) localStorage.setItem(KEY, JSON.stringify({ tasks: state.tasks, blocks: state.blocks }));
}

function readSaved(): { tasks: Task[]; blocks: Block[] } | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return Array.isArray(data?.tasks) && Array.isArray(data?.blocks) ? data : null;
  } catch {
    return null;
  }
}

async function load() {
  if (!supabase) {
    const data = readSaved() ?? { tasks: sampleTasks(), blocks: sampleBlocks() };
    state.tasks = data.tasks;
    state.blocks = data.blocks;
    persist();
    return;
  }
  if (!state.session) return;
  const [tasks, blocks, feed] = await Promise.all([
    supabase.from('tasks').select('*'),
    supabase.from('blocks').select('*'),
    supabase.from('lms_feeds').select('url,last_synced_at,last_error').maybeSingle(),
  ]);
  check(tasks);
  check(blocks);
  check(feed);
  state.tasks = tasks.data as Task[];
  state.blocks = (blocks.data as Block[]).map((b) => ({ ...b, starts: b.starts.slice(0, 5), ends: b.ends.slice(0, 5) }));
  state.feed = feed.data as Feed | null;
}

export async function init() {
  try {
    if (supabase) {
      state.session = (await supabase.auth.getSession()).data.session;
      supabase.auth.onAuthStateChange((_event, session) => {
        const changed = session?.user.id !== state.session?.user.id;
        state.session = session;
        if (!changed) return;
        state.tasks = [];
        state.blocks = [];
        state.feed = null;
        // Panggilan Supabase tidak boleh dilakukan langsung di dalam callback auth.
        setTimeout(() => guard(load));
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && state.session) guard(load);
      });
    }
    await load();
  } catch (e) {
    state.error = `Gagal memuat data: ${message(e)}`;
  } finally {
    state.ready = true;
  }
}

function put<T extends { id: string }>(list: T[], item: T) {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) list.push(item);
  else list[i] = item;
}

export const saveTask = (task: Task) =>
  guard(async () => {
    put(state.tasks, task);
    if (supabase) check(await supabase.from('tasks').upsert(task));
    persist();
  });

export const removeTask = (id: string) =>
  guard(async () => {
    state.tasks = state.tasks.filter((t) => t.id !== id);
    if (supabase) check(await supabase.from('tasks').delete().eq('id', id));
    persist();
  });

export const saveBlock = (block: Block) =>
  guard(async () => {
    put(state.blocks, block);
    if (supabase) check(await supabase.from('blocks').upsert(block));
    persist();
  });

export const removeBlock = (id: string) =>
  guard(async () => {
    state.blocks = state.blocks.filter((b) => b.id !== id);
    if (supabase) check(await supabase.from('blocks').delete().eq('id', id));
    persist();
  });

/** Impor dari file .ics. Status selesai, prioritas, dan catatan tidak ditimpa. */
export async function importItems(items: LmsItem[]): Promise<{ added: number; updated: number }> {
  let added = 0;
  const changed: Task[] = items.map((item) => {
    const old = state.tasks.find((t) => t.source_uid === item.uid);
    if (!old) added++;
    return {
      id: old?.id ?? crypto.randomUUID(),
      priority: old?.priority ?? 2,
      notes: old?.notes ?? '',
      done: old?.done ?? false,
      title: item.title,
      course: item.course,
      due_at: item.dueAt,
      source: 'lms',
      source_uid: item.uid,
    };
  });
  const ok = await guard(async () => {
    changed.forEach((t) => put(state.tasks, t));
    if (supabase && changed.length) check(await supabase.from('tasks').upsert(changed));
    persist();
  });
  if (!ok) throw new Error(state.error);
  return { added, updated: changed.length - added };
}

export async function saveFeed(raw: string) {
  if (!supabase) return;
  const url = checkFeedUrl(raw);
  if (!url) throw new Error('Tempel URL dari tombol "Get calendar URL" di lms.telkomuniversity.ac.id.');
  check(await supabase.from('lms_feeds').upsert({ user_id: state.session!.user.id, url, last_error: null }));
  await syncNow();
}

export async function removeFeed() {
  if (!supabase) return;
  check(await supabase.from('lms_feeds').delete().eq('user_id', state.session!.user.id));
  state.feed = null;
}

export async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase!.functions.invoke(name, { body });
  if (!error) return data as T;
  // Edge Function mengirim { error } yang lebih jelas daripada pesan bawaan.
  const detail = await (error as { context?: Response }).context?.json?.().catch(() => null);
  throw new Error(detail?.error ?? error.message);
}

export async function syncNow() {
  try {
    await invoke('sync-lms', {});
  } finally {
    await load();
  }
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export const ask = (messages: ChatMessage[]) =>
  invoke<{ reply: string }>('assistant', {
    messages,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

export function resetDemo() {
  state.tasks = [];
  state.blocks = [];
  persist();
}

export const openTasks = () =>
  state.tasks
    .filter((t) => !t.done)
    .sort((a, b) => (a.due_at ?? '9').localeCompare(b.due_at ?? '9') || a.priority - b.priority);
