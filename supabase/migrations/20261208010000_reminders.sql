-- Satu baris per perangkat yang mengaktifkan notifikasi.
create table public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 2000),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  lead_hours smallint[] not null default '{24,3}',
  time_zone text not null default 'Asia/Jakarta' check (char_length(time_zone) <= 100)
);
create index on public.push_subscriptions (user_id);

-- Catatan pengingat yang sudah terkirim. Hanya server yang memakainya.
create table public.reminder_log (
  endpoint text not null references public.push_subscriptions (endpoint) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  lead_hours smallint not null,
  due_at timestamptz not null,
  sent_at timestamptz not null default now(),
  primary key (endpoint, task_id, lead_hours, due_at)
);
create index on public.reminder_log (task_id);

alter table public.push_subscriptions enable row level security;
alter table public.reminder_log enable row level security;

create policy "milik sendiri" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.push_subscriptions, public.reminder_log from anon;
revoke all on public.reminder_log from authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions, public.reminder_log to service_role;
