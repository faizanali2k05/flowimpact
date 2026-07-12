-- GymPro single Supabase SQL script.
-- Run this whole file once in Supabase Dashboard > SQL Editor.
-- It creates the SaaS schema, RLS policies, module seed data, and the signup trigger used by the Expo app.

create extension if not exists "pgcrypto";

do $$
begin
  create type public.app_role as enum (
    'platform_owner',
    'gym_admin',
    'manager',
    'trainer',
    'member'
  );
exception
  when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_status as enum ('paid', 'unpaid', 'overdue', 'waived');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  phone text,
  email text,
  address text,
  timezone text not null default 'Asia/Karachi',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  gym_id uuid references public.gyms(id) on delete cascade,
  role public.app_role not null,
  full_name text not null,
  phone text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_gym_required_for_non_platform check (
    role = 'platform_owner' or gym_id is not null
  )
);

create table if not exists public.module_catalog (
  key text primary key,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

insert into public.module_catalog (key, name, description)
values
  ('member_management', 'Member Management', 'Create and maintain gym members'),
  ('billing', 'Billing', 'Fee management and payment status'),
  ('trainer_assignment', 'Trainer Assignment', 'Assign members to trainers'),
  ('chat', 'Chat', 'Trainer/member messaging and files'),
  ('health_records', 'Health Records', 'Member health conditions and files'),
  ('progress_tracking', 'Progress Tracking', 'Weekly progress logs and photos'),
  ('exercise_plans', 'Exercise Plans', 'Trainer assigned workout plans'),
  ('ai_chat', 'AI Chat', 'In-app AI assistant'),
  ('social_ai', 'Social AI', 'WhatsApp and Instagram AI replies'),
  ('fee_reminders', 'Fee Reminders', 'Automated due fee reminders'),
  ('reports', 'Reports', 'Revenue and performance reporting')
on conflict (key) do update
set name = excluded.name,
    description = excluded.description;

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  monthly_price numeric(12,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.plans (name, monthly_price)
values ('Starter', 0), ('Pro', 49), ('Enterprise', 149)
on conflict (name) do nothing;

create table if not exists public.plan_modules (
  plan_id uuid not null references public.plans(id) on delete cascade,
  module_key text not null references public.module_catalog(key) on delete cascade,
  primary key (plan_id, module_key)
);

create table if not exists public.gym_subscriptions (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  plan_id uuid not null references public.plans(id),
  status text not null default 'active',
  current_period_start date,
  current_period_end date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gym_modules (
  gym_id uuid not null references public.gyms(id) on delete cascade,
  module_key text not null references public.module_catalog(key) on delete cascade,
  enabled boolean not null default true,
  primary key (gym_id, module_key)
);

create table if not exists public.trainer_profiles (
  trainer_id uuid primary key references public.profiles(id) on delete cascade,
  gym_id uuid not null references public.gyms(id) on delete cascade,
  specialization text,
  schedule jsonb not null default '{}'::jsonb,
  bio text
);

create table if not exists public.memberships (
  member_id uuid primary key references public.profiles(id) on delete cascade,
  gym_id uuid not null references public.gyms(id) on delete cascade,
  join_date date not null default current_date,
  membership_type text,
  status text not null default 'active',
  emergency_contact jsonb not null default '{}'::jsonb
);

create table if not exists public.trainer_assignments (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  blood_pressure text,
  diabetes boolean,
  heart_conditions text,
  injuries text,
  medications text,
  allergies text,
  doctor_notes text,
  file_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null,
  status public.payment_status not null default 'unpaid',
  method text,
  due_date date,
  paid_at timestamptz,
  marked_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.progress_logs (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  weight_kg numeric(6,2),
  measurements jsonb not null default '{}'::jsonb,
  energy_level int check (energy_level between 1 and 10),
  workout_completion_percent int check (workout_completion_percent between 0 and 100),
  photo_urls text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (gym_id, member_id, trainer_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  chat_id uuid not null references public.chats(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text,
  file_urls text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.exercise_plans (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid not null references public.gyms(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  plan jsonb not null default '{}'::jsonb,
  file_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notification_tokens (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  expo_push_token text not null,
  platform text,
  created_at timestamptz not null default now(),
  unique (user_id, expo_push_token)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.webhook_endpoints (
  id uuid primary key default gen_random_uuid(),
  gym_id uuid references public.gyms(id) on delete cascade,
  name text not null,
  url text not null,
  secret_ref text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select *
  from public.profiles
  where id = auth.uid()
$$;

create or replace function public.current_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
$$;

create or replace function public.current_gym_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select gym_id
  from public.profiles
  where id = auth.uid()
$$;

create or replace function public.is_platform_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'platform_owner'
      and is_active
  )
$$;

create or replace function public.is_gym_staff(target_gym_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and gym_id = target_gym_id
      and role in ('gym_admin', 'manager')
      and is_active
  )
$$;

create or replace function public.is_assigned_trainer(target_member_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.trainer_assignments ta
    where ta.member_id = target_member_id
      and ta.trainer_id = auth.uid()
      and ta.ends_at is null
  )
$$;

create or replace function public.same_gym(target_gym_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_owner()
    or exists (
      select 1 from public.profiles
      where id = auth.uid()
        and gym_id = target_gym_id
        and is_active
    )
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  requested_role text := coalesce(metadata->>'role', 'gym_admin');
  new_role public.app_role;
  new_gym_id uuid;
  gym_name text;
  slug_base text;
  final_slug text;
  starter_plan_id uuid;
begin
  new_role := case requested_role
    when 'platform_owner' then 'platform_owner'::public.app_role
    when 'manager' then 'manager'::public.app_role
    when 'trainer' then 'trainer'::public.app_role
    when 'member' then 'member'::public.app_role
    else 'gym_admin'::public.app_role
  end;

  if new_role <> 'platform_owner' then
    gym_name := coalesce(nullif(trim(metadata->>'gym_name'), ''), split_part(new.email, '@', 1) || ' Gym');
    slug_base := trim(both '-' from lower(regexp_replace(gym_name, '[^a-zA-Z0-9]+', '-', 'g')));
    if slug_base = '' then
      slug_base := 'gym';
    end if;
    final_slug := slug_base || '-' || left(replace(new.id::text, '-', ''), 8);

    insert into public.gyms (name, slug, phone, email)
    values (gym_name, final_slug, nullif(trim(metadata->>'phone'), ''), new.email)
    returning id into new_gym_id;

    insert into public.gym_modules (gym_id, module_key, enabled)
    select new_gym_id, key, true
    from public.module_catalog
    on conflict do nothing;

    select id into starter_plan_id
    from public.plans
    where name = 'Starter'
    limit 1;

    if starter_plan_id is not null then
      insert into public.gym_subscriptions (gym_id, plan_id, status, current_period_start, current_period_end)
      values (new_gym_id, starter_plan_id, 'active', current_date, current_date + interval '30 days');
    end if;
  end if;

  insert into public.profiles (id, gym_id, role, full_name, phone)
  values (
    new.id,
    new_gym_id,
    new_role,
    coalesce(nullif(trim(metadata->>'full_name'), ''), split_part(new.email, '@', 1)),
    nullif(trim(metadata->>'phone'), '')
  )
  on conflict (id) do update
  set gym_id = excluded.gym_id,
      role = excluded.role,
      full_name = excluded.full_name,
      phone = excluded.phone,
      updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.gyms enable row level security;
alter table public.profiles enable row level security;
alter table public.module_catalog enable row level security;
alter table public.plans enable row level security;
alter table public.plan_modules enable row level security;
alter table public.gym_subscriptions enable row level security;
alter table public.gym_modules enable row level security;
alter table public.trainer_profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.trainer_assignments enable row level security;
alter table public.health_records enable row level security;
alter table public.payments enable row level security;
alter table public.progress_logs enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.exercise_plans enable row level security;
alter table public.notification_tokens enable row level security;
alter table public.audit_logs enable row level security;
alter table public.webhook_endpoints enable row level security;

drop policy if exists "gyms tenant read" on public.gyms;
create policy "gyms tenant read"
on public.gyms for select
to authenticated
using (public.is_platform_owner() or id = public.current_gym_id());

drop policy if exists "profiles tenant read" on public.profiles;
create policy "profiles tenant read"
on public.profiles for select
to authenticated
using (public.is_platform_owner() or gym_id = public.current_gym_id() or id = auth.uid());

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "module catalog read" on public.module_catalog;
create policy "module catalog read"
on public.module_catalog for select
to authenticated
using (true);

drop policy if exists "plans read" on public.plans;
create policy "plans read"
on public.plans for select
to authenticated
using (true);

drop policy if exists "plan modules read" on public.plan_modules;
create policy "plan modules read"
on public.plan_modules for select
to authenticated
using (true);

drop policy if exists "gym modules tenant read" on public.gym_modules;
create policy "gym modules tenant read"
on public.gym_modules for select
to authenticated
using (public.same_gym(gym_id));

drop policy if exists "gym subscriptions tenant read" on public.gym_subscriptions;
create policy "gym subscriptions tenant read"
on public.gym_subscriptions for select
to authenticated
using (public.same_gym(gym_id));

drop policy if exists "trainer profiles tenant read" on public.trainer_profiles;
create policy "trainer profiles tenant read"
on public.trainer_profiles for select
to authenticated
using (public.same_gym(gym_id));

drop policy if exists "memberships tenant read" on public.memberships;
create policy "memberships tenant read"
on public.memberships for select
to authenticated
using (
  public.is_platform_owner()
  or public.is_gym_staff(gym_id)
  or member_id = auth.uid()
  or public.is_assigned_trainer(member_id)
);

drop policy if exists "assignments tenant read" on public.trainer_assignments;
create policy "assignments tenant read"
on public.trainer_assignments for select
to authenticated
using (
  public.is_platform_owner()
  or public.is_gym_staff(gym_id)
  or member_id = auth.uid()
  or trainer_id = auth.uid()
);

drop policy if exists "health records role read" on public.health_records;
create policy "health records role read"
on public.health_records for select
to authenticated
using (
  public.is_platform_owner()
  or public.is_gym_staff(gym_id)
  or member_id = auth.uid()
  or public.is_assigned_trainer(member_id)
);

drop policy if exists "health records member write" on public.health_records;
create policy "health records member write"
on public.health_records for insert
to authenticated
with check (member_id = auth.uid() and gym_id = public.current_gym_id());

drop policy if exists "payments role read" on public.payments;
create policy "payments role read"
on public.payments for select
to authenticated
using (
  public.is_platform_owner()
  or public.is_gym_staff(gym_id)
  or member_id = auth.uid()
);

drop policy if exists "progress logs role read" on public.progress_logs;
create policy "progress logs role read"
on public.progress_logs for select
to authenticated
using (
  public.is_platform_owner()
  or public.is_gym_staff(gym_id)
  or member_id = auth.uid()
  or public.is_assigned_trainer(member_id)
);

drop policy if exists "progress logs member insert" on public.progress_logs;
create policy "progress logs member insert"
on public.progress_logs for insert
to authenticated
with check (member_id = auth.uid() and gym_id = public.current_gym_id());

drop policy if exists "chats participants read" on public.chats;
create policy "chats participants read"
on public.chats for select
to authenticated
using (
  public.is_platform_owner()
  or public.is_gym_staff(gym_id)
  or member_id = auth.uid()
  or trainer_id = auth.uid()
);

drop policy if exists "messages participants read" on public.messages;
create policy "messages participants read"
on public.messages for select
to authenticated
using (
  public.is_platform_owner()
  or public.is_gym_staff(gym_id)
  or exists (
    select 1 from public.chats c
    where c.id = messages.chat_id
      and (c.member_id = auth.uid() or c.trainer_id = auth.uid())
  )
);

drop policy if exists "messages participants insert" on public.messages;
create policy "messages participants insert"
on public.messages for insert
to authenticated
with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.chats c
    where c.id = chat_id
      and c.gym_id = gym_id
      and (c.member_id = auth.uid() or c.trainer_id = auth.uid())
  )
);

drop policy if exists "exercise plans role read" on public.exercise_plans;
create policy "exercise plans role read"
on public.exercise_plans for select
to authenticated
using (
  public.is_platform_owner()
  or public.is_gym_staff(gym_id)
  or member_id = auth.uid()
  or trainer_id = auth.uid()
);

drop policy if exists "notification tokens owner read" on public.notification_tokens;
create policy "notification tokens owner read"
on public.notification_tokens for select
to authenticated
using (user_id = auth.uid() or public.is_gym_staff(gym_id) or public.is_platform_owner());

drop policy if exists "notification tokens owner insert" on public.notification_tokens;
create policy "notification tokens owner insert"
on public.notification_tokens for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "audit logs staff read" on public.audit_logs;
create policy "audit logs staff read"
on public.audit_logs for select
to authenticated
using (public.is_platform_owner() or public.is_gym_staff(gym_id));

drop policy if exists "webhooks staff read" on public.webhook_endpoints;
create policy "webhooks staff read"
on public.webhook_endpoints for select
to authenticated
using (public.is_platform_owner() or public.is_gym_staff(gym_id));
