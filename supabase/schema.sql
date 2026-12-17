-- Trip Station — Supabase schema for multi-device production sync.
-- Run this in the Supabase SQL editor, then set .env from .env.example
-- and swap the store functions in public/assets/app.js for Supabase queries.
-- IMPORTANT: enable Supabase Auth and tighten these policies before launch —
-- the permissive policies below are for initial setup/demo only.

create table if not exists public.events (
  id text primary key,
  title text not null,
  title_bn text default '',
  date date not null,
  place text not null,
  price integer not null default 0,
  seats integer not null default 0,
  status text not null default 'active' check (status in ('active','cancelled')),
  description text default '',
  description_bn text default '',
  created_at timestamptz default now()
);
-- Note: "completed" is derived in the app (date < today and not cancelled),
-- exactly like the localStorage version — no cron job needed.

create table if not exists public.employees (
  id text primary key,               -- e.g. TS-001
  name text not null,
  role text not null,
  blood text default '',
  phone text not null,
  validity date,
  hidden boolean not null default false,  -- hidden = not public, ID verifies as not found
  created_at timestamptz default now()
);

create table if not exists public.bookings (
  ref text primary key,              -- e.g. TS-ABC123
  type text not null check (type in ('flight','hotel','bus','car','event','corporate')),
  name text not null,
  phone text not null,
  email text default '',
  date date,
  payment text default 'cash',       -- bkash | nagad | bank | cash (manual confirmation)
  details jsonb default '{}',
  estimate integer not null default 0,
  status text not null default 'pending'
    check (status in ('pending','confirmed','completed','cancelled')),
  created_at timestamptz default now()
);

alter table public.events enable row level security;
alter table public.employees enable row level security;
alter table public.bookings enable row level security;

-- Public read for events + visible employees; public insert for bookings.
create policy "public read events" on public.events for select using (true);
create policy "public read visible employees" on public.employees for select using (hidden = false);
create policy "public create bookings" on public.bookings for insert with check (true);
create policy "public track own booking" on public.bookings for select using (true);

-- TODO before launch: replace the policies below with auth-based admin-only
-- write access (e.g. using (auth.role() = 'authenticated')).
create policy "demo write events" on public.events for all using (true) with check (true);
create policy "demo write employees" on public.employees for all using (true) with check (true);
create policy "demo write bookings" on public.bookings for update using (true) with check (true);
create policy "demo delete bookings" on public.bookings for delete using (true);

insert into public.employees (id, name, role, blood, phone, validity, hidden)
values ('TS-001', 'Sazzadur Rahman Shihab', 'Event Team', 'B+', '+880 1302-937127', '2027-12-31', false)
on conflict (id) do nothing;
