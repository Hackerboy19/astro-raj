-- Astro Raj — PostgreSQL schema (Neon / Supabase / Vercel Postgres compatible)
-- Apply with: npm run db:migrate   (reads DATABASE_URL)
-- Customer birth details are personal data: they are stored only on the booking that needs them,
-- never logged, and only visible to authenticated admins.

create table if not exists customers (
  id          bigserial primary key,
  email       text not null unique,
  name        text not null,
  phone       text,
  country     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists consultation_bookings (
  id                  text primary key,                 -- AR-C-XXXXXX
  customer_id         bigint references customers(id),
  name                text not null,
  email               text not null,
  phone               text not null,
  country             text,
  service_slug        text not null,
  mode                text not null check (mode in ('online','offline')),
  call_type           text check (call_type in ('audio','video')),
  duration_minutes    int  check (duration_minutes in (15,30)),
  urgency             text check (urgency in ('normal','urgent')),
  tier_id             text,
  amount              numeric(10,2) not null default 0,
  currency            text not null default 'INR',
  slot_date           date,
  slot_time           text,                              -- HH:MM in IST
  user_timezone       text,
  birth_date          date,
  birth_time          text,
  birth_time_unsure   boolean not null default false,
  birth_place         jsonb,
  query               text,
  status              text not null default 'pending_payment',
  payment_status      text not null default 'unpaid',
  razorpay_order_id   text,
  razorpay_payment_id text,
  admin_notes         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists consultation_bookings_slot on consultation_bookings (slot_date, slot_time) where status not in ('cancelled','refunded');
create index if not exists consultation_bookings_email on consultation_bookings (email);

create table if not exists service_bookings (
  id                  text primary key,                 -- AR-S-XXXXXX
  customer_id         bigint references customers(id),
  service_slug        text not null,
  category            text not null,
  name                text not null,
  email               text not null,
  phone               text not null,
  country             text,
  mode                text not null check (mode in ('online','offline')),
  preferred_date      date,
  details             jsonb not null default '{}'::jsonb, -- gotra, sankalp names, wish, property details…
  amount              numeric(10,2) not null default 0,
  currency            text not null default 'INR',
  status              text not null default 'request',
  payment_status      text not null default 'unpaid',
  razorpay_order_id   text,
  razorpay_payment_id text,
  admin_notes         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table if not exists orders (
  id                  text primary key,                 -- AR-O-XXXXXX
  customer_id         bigint references customers(id),
  name                text not null,
  email               text not null,
  phone               text not null,
  shipping_address    jsonb,
  items               jsonb not null,                   -- [{kind, slug, name, unitPrice, qty}]
  subtotal            numeric(10,2) not null,
  shipping            numeric(10,2) not null default 0,
  discount            numeric(10,2) not null default 0,
  coupon_code         text,
  total               numeric(10,2) not null,
  currency            text not null default 'INR',
  status              text not null default 'pending_payment',
  payment_status      text not null default 'unpaid',
  razorpay_order_id   text,
  razorpay_payment_id text,
  courier             text,
  tracking_number     text,
  admin_notes         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists orders_email on orders (email);

create table if not exists enrolments (
  id            bigserial primary key,
  order_id      text references orders(id),
  course_slug   text not null,
  name          text not null,
  email         text not null,
  phone         text,
  status        text not null default 'active',
  progress      jsonb not null default '{}'::jsonb,
  certificate_issued_at timestamptz,
  created_at    timestamptz not null default now(),
  unique (order_id, course_slug)
);

create table if not exists payments (
  id                  bigserial primary key,
  entity_type         text not null,                    -- consultation | service | order
  entity_id           text not null,
  razorpay_order_id   text not null,
  razorpay_payment_id text,
  amount              numeric(10,2) not null,
  currency            text not null default 'INR',
  status              text not null default 'created',  -- created | captured | failed | refunded | partially_refunded
  refunded_amount     numeric(10,2) not null default 0,
  raw                 jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create unique index if not exists payments_rzp_order on payments (razorpay_order_id);

create table if not exists enquiries (
  id          bigserial primary key,
  type        text not null,                            -- contact | kundli | callback
  name        text not null,
  email       text,
  phone       text,
  subject     text,
  message     text,
  payload     jsonb,
  status      text not null default 'new',
  created_at  timestamptz not null default now()
);

create table if not exists coupons (
  code        text primary key,
  type        text not null check (type in ('percent','flat')),
  value       numeric(10,2) not null check (value > 0),
  applies_to  text not null default 'all' check (applies_to in ('all','products','courses')),
  min_amount  numeric(10,2) not null default 0,
  max_uses    int,
  used_count  int not null default 0,
  active      boolean not null default true,
  expires_at  timestamptz,
  created_at  timestamptz not null default now()
);

create table if not exists product_overrides (
  slug        text primary key,
  price       numeric(10,2),
  in_stock    boolean,
  stock_qty   int,
  updated_at  timestamptz not null default now()
);

create table if not exists admin_audit (
  id          bigserial primary key,
  actor       text not null default 'admin',
  action      text not null,
  entity      text not null,
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
