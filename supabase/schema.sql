-- ============================================================================
-- CrewConnect Supabase Schema, RLS Policies, Atomic RPCs & Seed Data
-- Run this entire script in your Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TABLES
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  location text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role text not null check (role in ('admin', 'manager')),
  company_id uuid references public.companies(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.designations (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.requirements (
  id uuid primary key default gen_random_uuid(),
  requester_company_id uuid not null references public.companies(id) on delete cascade,
  designation_id uuid not null references public.designations(id) on delete restrict,
  designation_name text not null,
  required_qty integer not null check (required_qty > 0),
  fulfilled_qty integer not null default 0 check (fulfilled_qty >= 0 and fulfilled_qty <= required_qty),
  location text not null,
  required_date text,
  status text not null default 'Open' check (status in ('Open', 'Partially Fulfilled', 'Fulfilled')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.availability (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  designation_id uuid not null references public.designations(id) on delete restrict,
  designation_name text not null,
  available_qty integer not null default 0 check (available_qty >= 0),
  location text not null,
  updated_at timestamptz not null default now(),
  unique (company_id, designation_id)
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  requirement_id uuid not null references public.requirements(id) on delete cascade,
  supplier_company_id uuid not null references public.companies(id) on delete cascade,
  offered_qty integer not null check (offered_qty > 0),
  status text not null default 'Pending' check (status in ('Pending', 'Accepted', 'Rejected')),
  submitted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create table if not exists public.fulfillments (
  id uuid primary key default gen_random_uuid(),
  requirement_id uuid not null references public.requirements(id) on delete cascade,
  offer_id uuid unique not null references public.offers(id) on delete cascade,
  requester_company_id uuid not null references public.companies(id) on delete cascade,
  supplier_company_id uuid not null references public.companies(id) on delete cascade,
  designation_name text not null,
  quantity integer not null check (quantity > 0),
  location text not null,
  created_at timestamptz not null default now(),
  status text not null default 'Fulfilled'
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete cascade,
  for_admin boolean not null default false,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

-- 2. HELPER FUNCTIONS FOR RLS
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.my_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id from public.profiles where id = auth.uid();
$$;

-- 3. ENABLE ROW LEVEL SECURITY
alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.designations enable row level security;
alter table public.requirements enable row level security;
alter table public.availability enable row level security;
alter table public.offers enable row level security;
alter table public.fulfillments enable row level security;
alter table public.notifications enable row level security;
alter table public.activities enable row level security;

-- Drop existing policies safely for idempotent re-runs
drop policy if exists "Authenticated read companies" on public.companies;
drop policy if exists "Admin manage companies" on public.companies;
drop policy if exists "Users read own profile or admin" on public.profiles;
drop policy if exists "Authenticated read designations" on public.designations;
drop policy if exists "Admin manage designations" on public.designations;
drop policy if exists "Authenticated read requirements" on public.requirements;
drop policy if exists "Managers insert own requirements" on public.requirements;
drop policy if exists "Managers delete own unfulfilled requirements" on public.requirements;
drop policy if exists "Authenticated read availability" on public.availability;
drop policy if exists "Managers manage own availability" on public.availability;
drop policy if exists "Participants and admin read offers" on public.offers;
drop policy if exists "Participants and admin read fulfillments" on public.fulfillments;
drop policy if exists "Recipients read notifications" on public.notifications;
drop policy if exists "Recipients update notifications" on public.notifications;
drop policy if exists "Authenticated read activities" on public.activities;
drop policy if exists "Authenticated insert activities" on public.activities;

-- Policies
create policy "Authenticated read companies"
  on public.companies for select to authenticated using (true);

create policy "Admin manage companies"
  on public.companies for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Users read own profile or admin"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "Authenticated read designations"
  on public.designations for select to authenticated using (true);

create policy "Admin manage designations"
  on public.designations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Authenticated read requirements"
  on public.requirements for select to authenticated using (true);

create policy "Managers insert own requirements"
  on public.requirements for insert to authenticated
  with check (
    requester_company_id = public.my_company_id()
    and exists (
      select 1 from public.companies c
      where c.id = public.my_company_id() and c.is_active = true
    )
  );

create policy "Managers delete own unfulfilled requirements"
  on public.requirements for delete to authenticated
  using (requester_company_id = public.my_company_id() and fulfilled_qty = 0);

create policy "Authenticated read availability"
  on public.availability for select to authenticated using (true);

create policy "Managers manage own availability"
  on public.availability for all to authenticated
  using (company_id = public.my_company_id() or public.is_admin())
  with check (company_id = public.my_company_id() or public.is_admin());

create policy "Participants and admin read offers"
  on public.offers for select to authenticated
  using (
    public.is_admin()
    or supplier_company_id = public.my_company_id()
    or exists (
      select 1 from public.requirements r
      where r.id = requirement_id and r.requester_company_id = public.my_company_id()
    )
  );

create policy "Participants and admin read fulfillments"
  on public.fulfillments for select to authenticated
  using (
    public.is_admin()
    or requester_company_id = public.my_company_id()
    or supplier_company_id = public.my_company_id()
  );

create policy "Recipients read notifications"
  on public.notifications for select to authenticated
  using (
    (public.is_admin() and for_admin = true)
    or company_id = public.my_company_id()
  );

create policy "Recipients update notifications"
  on public.notifications for update to authenticated
  using (
    (public.is_admin() and for_admin = true)
    or company_id = public.my_company_id()
  );

create policy "Authenticated read activities"
  on public.activities for select to authenticated using (true);

create policy "Authenticated insert activities"
  on public.activities for insert to authenticated with check (true);

-- 4. ATOMIC WORKFORCE EXCHANGE RPCS
create or replace function public.submit_workforce_offer(
  p_requirement_id uuid,
  p_offered_qty integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_supplier_id uuid;
  v_supplier_name text;
  v_supplier_active boolean;
  v_req record;
  v_remaining integer;
  v_my_available integer;
  v_offer_id uuid;
  v_requester_name text;
begin
  select p.company_id, c.name, c.is_active
  into v_supplier_id, v_supplier_name, v_supplier_active
  from public.profiles p
  join public.companies c on c.id = p.company_id
  where p.id = auth.uid();

  if v_supplier_id is null then
    raise exception 'Only company managers can submit offers.';
  end if;
  if not v_supplier_active then
    raise exception 'Your company is currently deactivated by Admin.';
  end if;

  select * into v_req from public.requirements where id = p_requirement_id for share;
  if not found then
    raise exception 'Requirement not found.';
  end if;
  if v_req.requester_company_id = v_supplier_id then
    raise exception 'You cannot share workers on your own requirement.';
  end if;
  if v_req.status = 'Fulfilled' then
    raise exception 'This requirement is already fulfilled.';
  end if;

  v_remaining := v_req.required_qty - v_req.fulfilled_qty;
  if p_offered_qty < 1 or p_offered_qty > v_remaining then
    raise exception 'Offered quantity must be between 1 and % remaining.', v_remaining;
  end if;

  select coalesce(sum(available_qty), 0)
  into v_my_available
  from public.availability
  where company_id = v_supplier_id and designation_id = v_req.designation_id;

  if p_offered_qty > v_my_available then
    raise exception 'You only have % available %.', v_my_available, v_req.designation_name;
  end if;

  insert into public.offers (requirement_id, supplier_company_id, offered_qty, status, submitted_by)
  values (p_requirement_id, v_supplier_id, p_offered_qty, 'Pending', auth.uid())
  returning id into v_offer_id;

  select name into v_requester_name from public.companies where id = v_req.requester_company_id;

  insert into public.notifications (company_id, title, message)
  values (
    v_req.requester_company_id,
    'New offer received',
    format('%s offered %s %s for %s.', v_supplier_name, p_offered_qty, v_req.designation_name, v_req.location)
  );

  insert into public.activities (actor, summary)
  values (
    v_supplier_name,
    format('Offered %s %s to %s', p_offered_qty, v_req.designation_name, v_requester_name)
  );

  return v_offer_id;
end;
$$;

create or replace function public.accept_workforce_offer(
  p_offer_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requester_id uuid;
  v_requester_name text;
  v_offer record;
  v_req record;
  v_avail record;
  v_supplier_name text;
  v_remaining integer;
  v_new_fulfilled integer;
  v_new_status text;
  v_ful_id uuid;
begin
  select p.company_id, c.name
  into v_requester_id, v_requester_name
  from public.profiles p
  join public.companies c on c.id = p.company_id
  where p.id = auth.uid();

  if v_requester_id is null then
    raise exception 'Only company managers can accept offers.';
  end if;

  select * into v_offer from public.offers where id = p_offer_id for update;
  if not found then
    raise exception 'Offer not found.';
  end if;
  if v_offer.status <> 'Pending' then
    raise exception 'This offer has already been processed.';
  end if;

  select * into v_req from public.requirements where id = v_offer.requirement_id for update;
  if v_req.requester_company_id <> v_requester_id then
    raise exception 'Unauthorized to accept this offer.';
  end if;

  v_remaining := v_req.required_qty - v_req.fulfilled_qty;
  if v_offer.offered_qty > v_remaining then
    raise exception 'Only % workers remaining on this requirement.', v_remaining;
  end if;

  select * into v_avail
  from public.availability
  where company_id = v_offer.supplier_company_id and designation_id = v_req.designation_id
  for update;

  select name into v_supplier_name from public.companies where id = v_offer.supplier_company_id;

  if not found or v_avail.available_qty < v_offer.offered_qty then
    raise exception '% does not have enough available %.', v_supplier_name, v_req.designation_name;
  end if;

  -- Deduct available quantity
  update public.availability
  set available_qty = available_qty - v_offer.offered_qty,
      updated_at = now()
  where id = v_avail.id;

  -- Update requirement
  v_new_fulfilled := v_req.fulfilled_qty + v_offer.offered_qty;
  v_new_status := case when v_new_fulfilled >= v_req.required_qty then 'Fulfilled' else 'Partially Fulfilled' end;

  update public.requirements
  set fulfilled_qty = v_new_fulfilled,
      status = v_new_status
  where id = v_req.id;

  -- Mark offer accepted
  update public.offers
  set status = 'Accepted',
      responded_at = now()
  where id = v_offer.id;

  -- Create fulfillment record
  insert into public.fulfillments (
    requirement_id, offer_id, requester_company_id, supplier_company_id,
    designation_name, quantity, location, status
  )
  values (
    v_req.id, v_offer.id, v_req.requester_company_id, v_offer.supplier_company_id,
    v_req.designation_name, v_offer.offered_qty, v_req.location, 'Fulfilled'
  )
  returning id into v_ful_id;

  -- Notify both companies
  insert into public.notifications (company_id, title, message) values
    (v_offer.supplier_company_id, 'Offer accepted',
     format('Shared %s %s with %s.', v_offer.offered_qty, v_req.designation_name, v_requester_name)),
    (v_req.requester_company_id,
     case when v_new_status = 'Fulfilled' then 'Requirement fulfilled' else 'Workers received' end,
     format('Received %s %s from %s.', v_offer.offered_qty, v_req.designation_name, v_supplier_name));

  insert into public.activities (actor, summary)
  values (
    v_requester_name,
    format('Accepted %s %s from %s (%s/%s)', v_offer.offered_qty, v_req.designation_name, v_supplier_name, v_new_fulfilled, v_req.required_qty)
  );

  return v_ful_id;
end;
$$;

create or replace function public.reject_workforce_offer(
  p_offer_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requester_id uuid;
  v_requester_name text;
  v_offer record;
  v_req record;
  v_supplier_name text;
begin
  select p.company_id, c.name
  into v_requester_id, v_requester_name
  from public.profiles p
  join public.companies c on c.id = p.company_id
  where p.id = auth.uid();

  if v_requester_id is null then
    raise exception 'Unauthorized.';
  end if;

  select * into v_offer from public.offers where id = p_offer_id for update;
  if not found or v_offer.status <> 'Pending' then
    raise exception 'Pending offer not found.';
  end if;

  select * into v_req from public.requirements where id = v_offer.requirement_id;
  if v_req.requester_company_id <> v_requester_id then
    raise exception 'Unauthorized.';
  end if;

  update public.offers
  set status = 'Rejected',
      responded_at = now()
  where id = v_offer.id;

  select name into v_supplier_name from public.companies where id = v_offer.supplier_company_id;

  insert into public.notifications (company_id, title, message)
  values (
    v_offer.supplier_company_id,
    'Offer declined',
    format('%s declined your offer of %s %s.', v_requester_name, v_offer.offered_qty, v_req.designation_name)
  );

  insert into public.activities (actor, summary)
  values (
    v_requester_name,
    format('Rejected offer of %s %s from %s', v_offer.offered_qty, v_req.designation_name, v_supplier_name)
  );
end;
$$;

-- 5. ENABLE REALTIME
do $$
begin
  alter publication supabase_realtime add table public.companies;
  alter publication supabase_realtime add table public.designations;
  alter publication supabase_realtime add table public.requirements;
  alter publication supabase_realtime add table public.availability;
  alter publication supabase_realtime add table public.offers;
  alter publication supabase_realtime add table public.fulfillments;
  alter publication supabase_realtime add table public.notifications;
  alter publication supabase_realtime add table public.activities;
exception when duplicate_object then
  null;
end $$;

-- 6. INITIAL SEED DATA (IDEMPOTENT)
insert into public.companies (id, code, name, location, is_active) values
  ('11111111-1111-4111-8111-111111111101', 'company_a', 'Company A', 'Pune', true),
  ('11111111-1111-4111-8111-111111111102', 'company_b', 'Company B', 'Pune', true),
  ('11111111-1111-4111-8111-111111111103', 'company_c', 'Company C', 'Chakan', true),
  ('11111111-1111-4111-8111-111111111104', 'company_d', 'Company D', 'Chakan', true)
on conflict (code) do nothing;

insert into public.designations (id, name) values
  ('22222222-2222-4222-8222-222222222201', 'Electrician'),
  ('22222222-2222-4222-8222-222222222202', 'Helper'),
  ('22222222-2222-4222-8222-222222222203', 'Technician'),
  ('22222222-2222-4222-8222-222222222204', 'Supervisor'),
  ('22222222-2222-4222-8222-222222222205', 'Welder'),
  ('22222222-2222-4222-8222-222222222206', 'Plumber'),
  ('22222222-2222-4222-8222-222222222207', 'Operator'),
  ('22222222-2222-4222-8222-222222222208', 'Labour'),
  ('22222222-2222-4222-8222-222222222209', 'Security Guard'),
  ('22222222-2222-4222-8222-222222222210', 'Housekeeping Staff')
on conflict (name) do nothing;

insert into public.requirements (id, requester_company_id, designation_id, designation_name, required_qty, fulfilled_qty, location, required_date, status, created_at) values
  ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Electrician', 2, 0, 'Pune', null, 'Open', now() - interval '2 hours'),
  ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111104', '22222222-2222-4222-8222-222222222202', 'Helper', 4, 0, 'Chakan', '2026-12-01', 'Open', now() - interval '3 hours'),
  ('33333333-3333-4333-8333-333333333303', '11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222205', 'Welder', 2, 0, 'Chakan', '2026-12-01', 'Open', now() - interval '1 day'),
  ('33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222208', 'Labour', 2, 2, 'Pune', '2026-11-20', 'Fulfilled', now() - interval '7 days')
on conflict (id) do nothing;

insert into public.availability (id, company_id, designation_id, designation_name, available_qty, location) values
  ('44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222201', 'Electrician', 5, 'Pune'),
  ('44444444-4444-4444-8444-444444444402', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222202', 'Helper', 8, 'Pune'),
  ('44444444-4444-4444-8444-444444444403', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222203', 'Technician', 3, 'Pune'),
  ('44444444-4444-4444-8444-444444444404', '11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222202', 'Helper', 3, 'Chakan'),
  ('44444444-4444-4444-8444-444444444405', '11111111-1111-4111-8111-111111111103', '22222222-2222-4222-8222-222222222201', 'Electrician', 3, 'Pune'),
  ('44444444-4444-4444-8444-444444444406', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222207', 'Operator', 4, 'Pune'),
  ('44444444-4444-4444-8444-444444444407', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222203', 'Technician', 2, 'Pune'),
  ('44444444-4444-4444-8444-444444444408', '11111111-1111-4111-8111-111111111104', '22222222-2222-4222-8222-222222222205', 'Welder', 3, 'Chakan'),
  ('44444444-4444-4444-8444-444444444409', '11111111-1111-4111-8111-111111111104', '22222222-2222-4222-8222-222222222201', 'Electrician', 2, 'Chakan')
on conflict (company_id, designation_id) do nothing;

insert into public.offers (id, requirement_id, supplier_company_id, offered_qty, status, created_at, responded_at) values
  ('55555555-5555-4555-8555-555555555501', '33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111103', 2, 'Pending', now() - interval '90 minutes', null),
  ('55555555-5555-4555-8555-555555555502', '33333333-3333-4333-8333-333333333304', '11111111-1111-4111-8111-111111111104', 2, 'Accepted', now() - interval '6 days', now() - interval '6 days')
on conflict (id) do nothing;

insert into public.fulfillments (id, requirement_id, offer_id, requester_company_id, supplier_company_id, designation_name, quantity, location, created_at, status) values
  ('66666666-6666-4666-8666-666666666601', '33333333-3333-4333-8333-333333333304', '55555555-5555-4555-8555-555555555502', '11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111104', 'Labour', 2, 'Pune', now() - interval '6 days', 'Fulfilled')
on conflict (offer_id) do nothing;

insert into public.notifications (id, company_id, for_admin, title, message, is_read, created_at) values
  ('77777777-7777-4777-8777-777777777701', '11111111-1111-4111-8111-111111111104', false, 'New offer received', 'Company C offered 2 Helpers for Chakan.', false, now() - interval '90 minutes'),
  ('77777777-7777-4777-8777-777777777702', '11111111-1111-4111-8111-111111111101', false, 'Requirement fulfilled', 'Received 2 Labours from Company D.', true, now() - interval '6 days')
on conflict (id) do nothing;

insert into public.activities (id, actor, summary, created_at) values
  ('88888888-8888-4888-8888-888888888801', 'Company C', 'Offered 2 Helpers to Company D', now() - interval '90 minutes'),
  ('88888888-8888-4888-8888-888888888802', 'Company A', 'Published requirement for 2 Electricians in Pune', now() - interval '2 hours'),
  ('88888888-8888-4888-8888-888888888803', 'Company D', 'Published requirement for 4 Helpers in Chakan', now() - interval '3 hours'),
  ('88888888-8888-4888-8888-888888888804', 'Company A', 'Accepted 2 Labours from Company D', now() - interval '6 days')
on conflict (id) do nothing;
