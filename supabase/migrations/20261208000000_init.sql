create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  course text not null default '' check (char_length(course) <= 200),
  due_at timestamptz,
  priority smallint not null default 2 check (priority between 1 and 3),
  notes text not null default '' check (char_length(notes) <= 4000),
  done boolean not null default false,
  source text not null default 'manual' check (source in ('manual', 'lms')),
  source_uid text,
  created_at timestamptz not null default now(),
  unique (user_id, source_uid)
);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  day smallint not null check (day between 1 and 7),
  starts time not null,
  ends time not null check (ends > starts),
  location text not null default '' check (char_length(location) <= 200),
  kind text not null default 'kuliah' check (kind in ('kuliah', 'belajar', 'lain'))
);
create index on public.blocks (user_id);

create table public.lms_feeds (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  last_synced_at timestamptz,
  last_error text
);

-- Kuota AI harian. Hanya server (service_role) yang boleh menyentuhnya.
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count integer not null default 0,
  primary key (user_id, day)
);

alter table public.tasks enable row level security;
alter table public.blocks enable row level security;
alter table public.lms_feeds enable row level security;
alter table public.ai_usage enable row level security;

create policy "milik sendiri" on public.tasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "milik sendiri" on public.blocks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "milik sendiri" on public.lms_feeds for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.tasks, public.blocks, public.lms_feeds, public.ai_usage from anon;
revoke all on public.ai_usage from authenticated;
grant select, insert, update, delete on public.tasks, public.blocks, public.lms_feeds to authenticated;
grant all on public.tasks, public.blocks, public.lms_feeds, public.ai_usage to service_role;

-- true bila masih ada jatah, sekaligus mencatat satu pemakaian.
create function public.consume_ai_quota(p_user uuid, p_limit integer)
returns boolean
language sql
set search_path = ''
as $$
  with used as (
    insert into public.ai_usage as u (user_id, day, count)
    select p_user, (now() at time zone 'Asia/Jakarta')::date, 1 where p_limit > 0
    on conflict (user_id, day) do update set count = u.count + 1 where u.count < p_limit
    returning 1
  )
  select exists (select 1 from used);
$$;
revoke execute on function public.consume_ai_quota from public, anon, authenticated;
grant execute on function public.consume_ai_quota to service_role;
