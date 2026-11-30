-- The Caravan Tribe — initial schema
-- Raw Expeditions Pvt. Ltd.
--
-- Tables: profiles, listings, listing_photos, blocked_dates, bookings, reviews, waitlist, survey_responses
-- Every table has row-level security. Status changes go through triggers so the browser can never
-- publish a listing or confirm a booking it isn't allowed to.

-- ---------------------------------------------------------------------------
-- helpers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- profiles: one row per signed-in user
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  phone       text check (phone is null or phone ~ '^\+?[0-9 ]{8,16}$'),
  city        text check (char_length(city) <= 80),
  is_host     boolean not null default false,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- True for admins, and for trusted server-side access (Supabase dashboard / SQL editor, service role).
-- Browser requests always run as the "anon" or "authenticated" role, so they only pass if the user is an admin.
-- Uses the session's SET ROLE value, which SECURITY DEFINER functions do not change.
create or replace function public.is_privileged() returns boolean
language sql stable as $$
  select coalesce(current_setting('role', true), 'none') not in ('anon', 'authenticated') or public.is_admin();
$$;

-- new auth user -> profile
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- users may not promote themselves
create or replace function public.guard_profile() returns trigger
language plpgsql as $$
begin
  if not public.is_privileged() then
    new.is_admin := old.is_admin;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile();

-- ---------------------------------------------------------------------------
-- listings: caravans and parks
-- ---------------------------------------------------------------------------
create table public.listings (
  id            uuid primary key default gen_random_uuid(),
  host_id       uuid not null references public.profiles (id) on delete cascade,
  kind          text not null check (kind in ('caravan', 'park')),
  title         text not null check (char_length(title) between 3 and 80),
  summary       text not null default '' check (char_length(summary) <= 400),
  region        text not null default '' check (char_length(region) <= 60),
  place         text not null default '' check (char_length(place) <= 120),
  lat           double precision check (lat between -90 and 90),
  lng           double precision check (lng between -180 and 180),
  rate          integer not null check (rate between 300 and 200000),     -- ₹ per night
  -- caravans
  caravan_type  text check (caravan_type in ('Campervan', 'Motorhome', 'Trailer', 'Luxury', 'Budget')),
  sleeps        integer check (sleeps between 1 and 12),
  gearbox       text check (char_length(gearbox) <= 30),
  fuel          text check (char_length(fuel) <= 30),
  drive         text check (char_length(drive) <= 30),
  use_modes     text[] not null default '{}'
                 check (use_modes <@ array['self_drive', 'delivered']::text[]),
  features      text[] not null default '{}',
  deposit       integer not null default 0 check (deposit between 0 and 100000),
  -- parks
  place_kind    text check (place_kind in ('Established caravan park', 'Private land', 'Resort / campsite', 'Farm', 'Government / forest site', 'Open campsite')),
  amenities     text[] not null default '{}',
  spots         integer check (spots between 1 and 200),
  -- lifecycle
  status        text not null default 'draft'
                 check (status in ('draft', 'submitted', 'live', 'paused', 'rejected')),
  review_note   text,                                                    -- admin feedback
  is_sample     boolean not null default false,                          -- demo data shown with a "Sample" label; delete before launch
  rating        numeric(2, 1),
  review_count  integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint caravan_fields check (kind <> 'caravan' or (sleeps is not null and caravan_type is not null and cardinality(use_modes) > 0)),
  constraint park_fields check (kind <> 'park' or (spots is not null and place_kind is not null))
);
create index listings_live_idx on public.listings (status, kind, region);
create index listings_host_idx on public.listings (host_id);
create trigger listings_touch before update on public.listings
  for each row execute function public.touch_updated_at();

-- hosts: draft <-> submitted, live <-> paused; only admins can make something live or reject it
create or replace function public.guard_listing() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_privileged() then
      new.status := case when new.status = 'submitted' then 'submitted' else 'draft' end;
      new.review_note := null;
      new.is_sample := false;
    end if;
    new.rating := null; new.review_count := 0;     -- ratings only ever come from real reviews
    update public.profiles set is_host = true where id = new.host_id and not is_host;
    return new;
  end if;

  new.host_id := old.host_id;                       -- a listing never changes owner
  if not public.is_privileged() then
    -- rating and review_count are only written by the reviews trigger (nested trigger depth > 1)
    if pg_trigger_depth() < 2 then
      new.rating := old.rating; new.review_count := old.review_count;
    end if;
    new.review_note := old.review_note; new.is_sample := old.is_sample;
    if new.status <> old.status and not (
         (old.status in ('draft', 'rejected') and new.status = 'submitted')
      or (old.status = 'submitted' and new.status = 'draft')
      or (old.status = 'live' and new.status = 'paused')
      or (old.status = 'paused' and new.status in ('live', 'draft'))
    ) then
      raise exception 'Listing status cannot change from % to %', old.status, new.status using errcode = '42501';
    end if;
    -- editing a live listing's price or core facts sends it back for review
    if old.status in ('live', 'paused') and new.status in ('live', 'paused') and (
         new.title is distinct from old.title or new.kind is distinct from old.kind or new.place is distinct from old.place
    ) then
      new.status := 'submitted';
    end if;
  end if;
  return new;
end $$;
create trigger listings_guard before insert or update on public.listings
  for each row execute function public.guard_listing();

-- ---------------------------------------------------------------------------
-- photos (files live in the storage bucket "listing-photos" under <host_id>/<listing_id>/...)
-- ---------------------------------------------------------------------------
create table public.listing_photos (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.listings (id) on delete cascade,
  path        text not null check (char_length(path) <= 300),       -- storage path, or a full https URL for sample photos
  credit      text check (char_length(credit) <= 200),                  -- photographer credit when required by the licence
  position    integer not null default 0,
  taken_on    date,                                   -- shown as "photographed Nov 2026"
  created_at  timestamptz not null default now()
);
create index listing_photos_listing_idx on public.listing_photos (listing_id, position);
create unique index listing_photos_path_idx on public.listing_photos (listing_id, path);

-- ---------------------------------------------------------------------------
-- blocked dates set by the host
-- ---------------------------------------------------------------------------
create table public.blocked_dates (
  listing_id  uuid not null references public.listings (id) on delete cascade,
  day         date not null,
  primary key (listing_id, day)
);

-- ---------------------------------------------------------------------------
-- bookings (v1: requests the host accepts; payment handled outside the app)
-- ---------------------------------------------------------------------------
create table public.bookings (
  id            uuid primary key default gen_random_uuid(),
  ref           text not null unique default ('TCT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  listing_id    uuid not null references public.listings (id) on delete restrict,
  traveller_id  uuid not null references public.profiles (id) on delete cascade,
  host_id       uuid not null references public.profiles (id) on delete cascade,
  start_date    date not null,
  end_date      date not null,
  guests        integer not null check (guests between 1 and 12),
  mode          text check (mode in ('self_drive', 'delivered')),
  deliver_to    uuid references public.listings (id) on delete set null,
  cancel_policy text not null default 'standard' check (cancel_policy in ('flex', 'standard', 'nonref')),
  addons        text[] not null default '{}',
  quote         jsonb not null default '{}'::jsonb,   -- price lines shown to the traveller at request time
  total         integer not null check (total >= 0),
  message       text check (char_length(message) <= 1000),
  status        text not null default 'requested'
                 check (status in ('requested', 'accepted', 'declined', 'cancelled', 'completed')),
  host_note     text check (char_length(host_note) <= 500),
  paid_at       timestamptz,                          -- set by the host or admin when the UPI / offline payment arrives
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint dates_ok check (end_date > start_date and end_date - start_date <= 60)
);
create index bookings_traveller_idx on public.bookings (traveller_id, start_date desc);
create index bookings_host_idx on public.bookings (host_id, status, start_date);
create index bookings_listing_idx on public.bookings (listing_id, status, start_date);
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

create or replace function public.dates_taken(p_listing uuid, p_start date, p_end date, p_ignore uuid default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.bookings b
    where b.listing_id = p_listing and b.status = 'accepted' and b.id is distinct from p_ignore
      and b.start_date < p_end and p_start < b.end_date
  ) or exists (
    select 1 from public.blocked_dates d
    where d.listing_id = p_listing and d.day >= p_start and d.day < p_end
  );
$$;

create or replace function public.guard_booking() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  l public.listings;
begin
  if tg_op = 'INSERT' then
    select * into l from public.listings where id = new.listing_id;
    if l.id is null or l.status <> 'live' then
      raise exception 'This listing is not taking bookings' using errcode = '42501';
    end if;
    if l.host_id = new.traveller_id then
      raise exception 'You cannot book your own listing' using errcode = '42501';
    end if;
    if new.start_date < current_date then
      raise exception 'Start date is in the past' using errcode = '22023';
    end if;
    if l.kind = 'caravan' and new.guests > l.sleeps then
      raise exception 'This caravan sleeps %', l.sleeps using errcode = '22023';
    end if;
    if public.dates_taken(new.listing_id, new.start_date, new.end_date) then
      raise exception 'Those dates are not available' using errcode = '23P01';
    end if;
    new.host_id := l.host_id;
    new.status := 'requested';
    new.host_note := null;
    return new;
  end if;

  -- UPDATE: allowed transitions only
  new.listing_id := old.listing_id; new.traveller_id := old.traveller_id; new.host_id := old.host_id;
  new.ref := old.ref; new.total := old.total; new.quote := old.quote;
  new.start_date := old.start_date; new.end_date := old.end_date; new.guests := old.guests;
  if not public.is_privileged() and (auth.uid() is distinct from old.host_id or old.status <> 'accepted') then
    new.paid_at := old.paid_at;                     -- only the host of an accepted booking records payment
  end if;
  if new.status = old.status then
    if auth.uid() = old.host_id then new.message := old.message; else new.host_note := old.host_note; end if;
    return new;
  end if;
  if public.is_privileged() then
    null;
  elsif auth.uid() = old.host_id and old.status = 'requested' and new.status in ('accepted', 'declined') then
    null;
  elsif auth.uid() = old.host_id and old.status = 'accepted' and new.status = 'completed' and old.end_date <= current_date then
    null;
  elsif auth.uid() = old.traveller_id and old.status in ('requested', 'accepted') and new.status = 'cancelled' then
    null;
  else
    raise exception 'Booking cannot change from % to %', old.status, new.status using errcode = '42501';
  end if;
  if new.status = 'accepted' and public.dates_taken(old.listing_id, old.start_date, old.end_date, old.id) then
    raise exception 'Those dates were just taken by another booking' using errcode = '23P01';
  end if;
  return new;
end $$;
create trigger bookings_guard before insert or update on public.bookings
  for each row execute function public.guard_booking();

-- ---------------------------------------------------------------------------
-- reviews: one per completed booking, by the traveller
-- ---------------------------------------------------------------------------
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null unique references public.bookings (id) on delete cascade,
  listing_id  uuid not null references public.listings (id) on delete cascade,
  author_id   uuid not null references public.profiles (id) on delete cascade,
  stars       integer not null check (stars between 1 and 5),
  likes       text[] not null default '{}',
  body        text not null default '' check (char_length(body) <= 2000),
  created_at  timestamptz not null default now()
);
create index reviews_listing_idx on public.reviews (listing_id, created_at desc);

create or replace function public.guard_review() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  b public.bookings;
begin
  select * into b from public.bookings where id = new.booking_id;
  if b.id is null or b.traveller_id <> auth.uid() or b.status <> 'completed' then
    raise exception 'You can review a trip after it is completed' using errcode = '42501';
  end if;
  new.author_id := b.traveller_id;
  new.listing_id := b.listing_id;
  return new;
end $$;
create trigger reviews_guard before insert on public.reviews
  for each row execute function public.guard_review();

create or replace function public.refresh_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  lid uuid := coalesce(new.listing_id, old.listing_id);
begin
  update public.listings l set
    rating = (select round(avg(stars)::numeric, 1) from public.reviews r where r.listing_id = lid),
    review_count = (select count(*) from public.reviews r where r.listing_id = lid)
  where l.id = lid;
  return null;
end $$;
create trigger reviews_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_rating();

-- ---------------------------------------------------------------------------
-- awareness: waitlist and the traveller survey (anyone may submit; only admins read)
-- ---------------------------------------------------------------------------
create table public.waitlist (
  id          uuid primary key default gen_random_uuid(),
  email       text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone       text check (phone is null or phone ~ '^\+?[0-9 ]{8,16}$'),
  role        text not null default 'traveller' check (role in ('traveller', 'caravan_owner', 'landowner')),
  city        text check (char_length(city) <= 80),
  created_at  timestamptz not null default now(),
  constraint contact check (email is not null or phone is not null)
);
create table public.survey_responses (
  id          uuid primary key default gen_random_uuid(),
  answers     jsonb not null check (pg_column_size(answers) < 8000),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- public views (only safe columns)
-- ---------------------------------------------------------------------------
create view public.host_cards with (security_invoker = false) as
  select p.id, split_part(p.full_name, ' ', 1) as first_name, p.created_at
  from public.profiles p
  where exists (select 1 from public.listings l where l.host_id = p.id and l.status = 'live');

-- reviews with the author's first name only
create view public.review_cards with (security_invoker = false) as
  select r.id, r.booking_id, r.listing_id, r.author_id, r.stars, r.likes, r.body, r.created_at,
         split_part(p.full_name, ' ', 1) as author_name
  from public.reviews r join public.profiles p on p.id = r.author_id;

-- booked nights for the public calendar, without revealing who booked
create view public.unavailable_days with (security_invoker = false) as
  select b.listing_id, d::date as day
  from public.bookings b
  join public.listings l on l.id = b.listing_id and l.status = 'live'
  cross join lateral generate_series(b.start_date, b.end_date - 1, interval '1 day') d
  where b.status = 'accepted'
  union
  select bd.listing_id, bd.day
  from public.blocked_dates bd
  join public.listings l on l.id = bd.listing_id and l.status = 'live';

-- ---------------------------------------------------------------------------
-- row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.listings         enable row level security;
alter table public.listing_photos   enable row level security;
alter table public.blocked_dates    enable row level security;
alter table public.bookings         enable row level security;
alter table public.reviews          enable row level security;
alter table public.waitlist         enable row level security;
alter table public.survey_responses enable row level security;

-- profiles
create policy "read own profile"  on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
-- a booking's host and traveller can see each other's name and phone
create policy "booking parties see each other" on public.profiles for select using (
  exists (select 1 from public.bookings b where (b.host_id = profiles.id and b.traveller_id = auth.uid() and b.status = 'accepted')
                                            or (b.traveller_id = profiles.id and b.host_id = auth.uid()))
);

-- listings
create policy "anyone reads live listings" on public.listings for select using (status = 'live' or host_id = auth.uid() or public.is_admin());
create policy "hosts create listings"      on public.listings for insert with check (host_id = auth.uid());
create policy "hosts edit own listings"    on public.listings for update using (host_id = auth.uid() or public.is_admin()) with check (host_id = auth.uid() or public.is_admin());
create policy "hosts delete own drafts"    on public.listings for delete using ((host_id = auth.uid() and status in ('draft', 'rejected')) or public.is_admin());

-- photos
create policy "read photos of visible listings" on public.listing_photos for select using (
  exists (select 1 from public.listings l where l.id = listing_id and (l.status = 'live' or l.host_id = auth.uid() or public.is_admin())));
create policy "hosts manage own photos" on public.listing_photos for all using (
  exists (select 1 from public.listings l where l.id = listing_id and l.host_id = auth.uid())) with check (
  exists (select 1 from public.listings l where l.id = listing_id and l.host_id = auth.uid()));

-- blocked dates
create policy "hosts manage blocked dates" on public.blocked_dates for all using (
  exists (select 1 from public.listings l where l.id = listing_id and (l.host_id = auth.uid() or public.is_admin()))) with check (
  exists (select 1 from public.listings l where l.id = listing_id and l.host_id = auth.uid()));

-- bookings
create policy "parties read bookings" on public.bookings for select using (traveller_id = auth.uid() or host_id = auth.uid() or public.is_admin());
create policy "travellers request"    on public.bookings for insert with check (traveller_id = auth.uid());
create policy "parties update"        on public.bookings for update using (traveller_id = auth.uid() or host_id = auth.uid() or public.is_admin());

-- reviews
create policy "anyone reads reviews"  on public.reviews for select using (true);
create policy "travellers review"     on public.reviews for insert with check (author_id = auth.uid());

-- awareness
create policy "anyone joins waitlist" on public.waitlist for insert with check (true);
create policy "admins read waitlist"  on public.waitlist for select using (public.is_admin());
create policy "anyone answers survey" on public.survey_responses for insert with check (true);
create policy "admins read survey"    on public.survey_responses for select using (public.is_admin());

-- grants (Supabase roles)
grant usage on schema public to anon, authenticated;
grant select on public.listings, public.listing_photos, public.reviews, public.review_cards, public.host_cards, public.unavailable_days to anon, authenticated;
grant insert on public.waitlist, public.survey_responses to anon, authenticated;
grant select, insert, update, delete on public.listings, public.listing_photos, public.blocked_dates to authenticated;
grant select, insert, update on public.bookings, public.profiles to authenticated;
grant insert on public.reviews to authenticated;
grant select on public.waitlist, public.survey_responses, public.blocked_dates to authenticated;
grant execute on function public.is_admin(), public.is_privileged(), public.dates_taken(uuid, date, date, uuid) to anon, authenticated;
