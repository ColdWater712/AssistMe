// Menjalankan migrasi di Postgres tertanam dan memeriksa aturan akses (RLS).
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
const db = new PGlite();

async function as(role: 'authenticated' | 'anon' | 'service_role', user: string, sql: string) {
  await db.exec(`reset role; select set_config('test.uid', '${user}', false); set role ${role};`);
  return (await db.query<Record<string, unknown>>(sql)).rows;
}

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    insert into auth.users values ('${A}'), ('${B}');
  `);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const file of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(file, dir), 'utf8'));
  await as('authenticated', A, `insert into tasks (title) values ('punya A')`);
}, 60_000);

describe('aturan akses', () => {
  it('pengguna lain tidak bisa membaca atau mengubah', async () => {
    expect(await as('authenticated', B, 'select * from tasks')).toHaveLength(0);
    expect(await as('authenticated', B, `update tasks set title = 'x' returning id`)).toHaveLength(0);
    await expect(as('authenticated', B, `insert into tasks (user_id, title) values ('${A}', 'x')`)).rejects.toThrow();
  });

  it('tanpa login tidak bisa membaca', async () => {
    await expect(as('anon', '', 'select * from tasks')).rejects.toThrow();
  });

  it('pengguna tidak bisa mengakali kuota AI', async () => {
    await expect(as('authenticated', A, 'delete from ai_usage')).rejects.toThrow();
    await expect(as('authenticated', A, `select consume_ai_quota('${A}', 999)`)).rejects.toThrow();
  });

  it('kuota berhenti di batasnya', async () => {
    const take = async () => (await as('service_role', '', `select consume_ai_quota('${A}', 2) as ok`))[0].ok;
    expect([await take(), await take(), await take()]).toEqual([true, true, false]);
  });

  it('sinkron ulang tidak menimpa status selesai', async () => {
    const sync = (title: string) =>
      as('service_role', '', `insert into tasks (user_id, source, source_uid, title) values ('${A}', 'lms', 'u1', '${title}')
        on conflict (user_id, source_uid) do update set title = excluded.title`);
    await sync('lama');
    await as('authenticated', A, `update tasks set done = true where source_uid = 'u1'`);
    await sync('baru');
    expect(await as('authenticated', A, `select title, done from tasks where source_uid = 'u1'`)).toEqual([{ title: 'baru', done: true }]);
  });
});

describe('notifikasi', () => {
  const add = `insert into push_subscriptions (endpoint, p256dh, auth) values ('https://fcm.googleapis.com/a', 'k', 'a')`;

  it('langganan hanya terlihat pemiliknya', async () => {
    await as('authenticated', A, add);
    expect(await as('authenticated', A, 'select * from push_subscriptions')).toHaveLength(1);
    expect(await as('authenticated', B, 'select * from push_subscriptions')).toHaveLength(0);
    expect(await as('authenticated', B, 'delete from push_subscriptions returning endpoint')).toHaveLength(0);
  });

  it('catatan terkirim tertutup bagi pengguna dan ikut terhapus', async () => {
    await expect(as('authenticated', A, 'select * from reminder_log')).rejects.toThrow();
    await as('service_role', '', `insert into reminder_log (endpoint, task_id, lead_hours, due_at)
      select 'https://fcm.googleapis.com/a', id, 3, now() from tasks limit 1`);
    await as('authenticated', A, 'delete from push_subscriptions');
    expect(await as('service_role', '', 'select * from reminder_log')).toHaveLength(0);
  });
});
