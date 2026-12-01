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

-- ═══════════════════════ v2 — revenue, international, CMS, staff (additive) ═══════════════════════

-- Admin-editable price list for every sellable item. key = consult:<tier> | service:<slug> | course:<slug>
-- | product:<slug> | report:<code> | membership:<code>. INR falls back to the catalogue when no row exists;
-- other currencies are only offered when an active row exists AND the currency is enabled (SUPPORTED_CURRENCIES).
create table if not exists price_list (
  key         text not null,
  currency    text not null default 'INR',
  amount      numeric(12,2) not null check (amount >= 0),
  compare_at  numeric(12,2),
  active      boolean not null default true,
  updated_at  timestamptz not null default now(),
  primary key (key, currency)
);

create table if not exists report_types (
  code        text primary key,
  name        text not null,
  summary     text not null,
  delivery    text not null check (delivery in ('instant','expert')),
  turnaround  text,
  needs_partner boolean not null default false,
  active      boolean not null default false,
  sort        int not null default 0
);
insert into report_types (code, name, summary, delivery, turnaround, needs_partner, active, sort) values
  ('free-kundli', 'Free Janma Kundli (Automated)', 'Rashi (D1) & Navamsa (D9) charts, planetary positions, nakshatra and Vimshottari Mahadasha timeline — calculated automatically and delivered instantly as a PDF.', 'instant', 'Instant download', false, true, 1),
  ('detailed-kundli', 'Detailed Kundli Report by Guruji', 'Automated chart appendix plus a written life-reading prepared personally by Astrologer Rajat Thakur.', 'expert', 'Prepared personally by Guruji', false, false, 2),
  ('marriage-compatibility', 'Marriage Compatibility Report', 'Both charts calculated automatically; Guna Milan, Mangal dosha and Navamsha compatibility analysed personally by Guruji.', 'expert', 'Prepared personally by Guruji', true, false, 3),
  ('career-analysis', 'Career & Business Analysis Report', '10th house, Dashamsha and dasha-timing analysis for career and business decisions, written by Guruji.', 'expert', 'Prepared personally by Guruji', false, false, 4)
on conflict (code) do nothing;

create table if not exists report_orders (
  id                  text primary key,               -- AR-R-XXXXXX
  report_code         text not null references report_types(code),
  customer_id         bigint references customers(id),
  name                text not null,
  email               text not null,
  phone               text,
  country             text,
  birth               jsonb not null,                 -- {name,date,time,unsure,place{label,latitude,longitude,timezone}}
  partner             jsonb,
  questions           text,
  currency            text not null default 'INR',
  amount              numeric(12,2) not null default 0,
  status              text not null default 'pending_payment', -- pending_payment|paid|in_preparation|delivered|cancelled|refunded
  payment_status      text not null default 'unpaid',
  razorpay_order_id   text,
  razorpay_payment_id text,
  pdf                 bytea,
  pdf_name            text,
  delivered_at        timestamptz,
  download_token      text unique,
  admin_notes         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists report_orders_email on report_orders (email);

create table if not exists membership_plans (
  code          text primary key,
  name          text not null,
  summary       text not null default '',
  benefits      jsonb not null default '[]'::jsonb,
  duration_days int not null default 365 check (duration_days > 0),
  active        boolean not null default false,
  sort          int not null default 0,
  created_at    timestamptz not null default now()
);

create table if not exists memberships (
  id                  text primary key,               -- AR-M-XXXXXX
  plan_code           text not null references membership_plans(code),
  customer_id         bigint references customers(id),
  name                text not null,
  email               text not null,
  phone               text,
  currency            text not null default 'INR',
  amount              numeric(12,2) not null default 0,
  status              text not null default 'pending_payment', -- pending_payment|active|expired|cancelled|refunded
  payment_status      text not null default 'unpaid',
  starts_at           timestamptz,
  expires_at          timestamptz,
  razorpay_order_id   text,
  razorpay_payment_id text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists memberships_email on memberships (email);

create table if not exists course_lessons (
  id            bigserial primary key,
  course_slug   text not null,
  module_title  text not null,
  title         text not null,
  video_url     text,                                 -- YouTube (unlisted) / Vimeo / Bunny / any https embed URL
  duration      text,
  notes         text,
  sort          int not null default 0,
  free_preview  boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists course_lessons_course on course_lessons (course_slug, sort);

create table if not exists lesson_progress (
  email         text not null,
  lesson_id     bigint not null references course_lessons(id) on delete cascade,
  completed_at  timestamptz not null default now(),
  primary key (email, lesson_id)
);

create table if not exists certificates (
  id            text primary key,                     -- AR-CERT-XXXXXX (public verification id)
  email         text not null,
  name          text not null,
  course_slug   text not null,
  issued_at     timestamptz not null default now(),
  revoked       boolean not null default false,
  unique (email, course_slug)
);

create table if not exists login_tokens (
  token_hash  text primary key,
  email       text not null,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

alter table coupons add column if not exists referrer_email text;
alter table coupons add column if not exists referrer_name text;
create table if not exists coupon_redemptions (
  id          bigserial primary key,
  code        text not null,
  entity      text not null,
  entity_id   text not null,
  email       text not null,
  discount    numeric(12,2) not null,
  currency    text not null default 'INR',
  created_at  timestamptz not null default now(),
  unique (code, entity, entity_id)
);

create table if not exists site_content (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

create table if not exists staff_users (
  id            bigserial primary key,
  email         text not null unique,
  name          text not null,
  password_hash text not null,                         -- scrypt$salt$hash
  role          text not null default 'staff' check (role in ('owner','manager','staff')),
  permissions   text[] not null default '{}',
  active        boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now()
);

alter table orders add column if not exists country text;

-- v3: admin-managed testimonials (site falls back to data/live/testimonials.json while this table is empty)
create table if not exists testimonials (
  id serial primary key,
  name text not null,
  location text not null default '',
  service text not null default '',
  quote text not null,
  date_label text not null default '',
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists testimonials_pub_idx on testimonials (published, sort);

-- ============================================================
-- v4: monetisation — consent & CRM, transaction logs, invoices, subscriptions,
--     inventory quantities, pooja quote payments, quizzes & assignments, reminders
-- ============================================================
alter table customers add column if not exists marketing_email boolean not null default false;
alter table customers add column if not exists marketing_whatsapp boolean not null default false;
alter table customers add column if not exists reminders boolean not null default true;   -- service reminders (transactional)
alter table customers add column if not exists consent_at timestamptz;
alter table customers add column if not exists consent_source text;
alter table customers add column if not exists unsubscribed_at timestamptz;

alter table payments add column if not exists attribution jsonb;                          -- {source,medium,campaign,coupon,ga_cid}
create index if not exists payments_status_created on payments (status, created_at);

create table if not exists payment_events (
  id                  bigserial primary key,
  razorpay_order_id   text,
  razorpay_payment_id text,
  subscription_id     text,
  event               text not null,          -- order.created | checkout.verified | webhook.<event> | reconcile.captured | refund.created …
  source              text not null,          -- checkout | webhook | reconcile | admin
  amount              numeric(12,2),
  payload             jsonb,
  created_at          timestamptz not null default now()
);
create index if not exists payment_events_order on payment_events (razorpay_order_id);

create table if not exists invoices (
  number      text primary key,               -- AR/2026-27/000001
  entity      text not null,
  entity_id   text not null,
  issued_at   timestamptz not null default now(),
  currency    text not null default 'INR',
  amount      numeric(12,2) not null,
  tax         jsonb,                          -- snapshot of tax settings used (null = no tax applied)
  unique (entity, entity_id)
);
create sequence if not exists invoice_seq;

create table if not exists notification_log (
  id          bigserial primary key,
  kind        text not null,                  -- booking_reminder | renewal_reminder | course_nudge | abandoned_checkout | followup | quote_ready | status_update
  entity_id   text not null,
  email       text,
  sent        boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (kind, entity_id)
);

alter table membership_plans add column if not exists billing text not null default 'one_time';  -- one_time | recurring
alter table membership_plans add column if not exists billing_interval text;                       -- monthly | yearly (recurring only)
alter table membership_plans add column if not exists razorpay_plan_id text;                       -- plan_xxx from Razorpay Subscriptions
alter table memberships add column if not exists razorpay_subscription_id text;
alter table memberships add column if not exists cancel_at_period_end boolean not null default false;
alter table memberships add column if not exists renewals int not null default 0;
create unique index if not exists memberships_sub on memberships (razorpay_subscription_id) where razorpay_subscription_id is not null;

alter table service_bookings add column if not exists pay_token text;
alter table service_bookings add column if not exists quoted_at timestamptz;
alter table service_bookings add column if not exists scheduled_for text;

alter table enquiries add column if not exists topic text;
alter table enquiries add column if not exists reference text;

create table if not exists course_quizzes (
  id           serial primary key,
  course_slug  text not null,
  title        text not null,
  questions    jsonb not null,                -- [{q, options:[..], answer:index}]
  pass_percent int not null default 70 check (pass_percent between 1 and 100),
  sort         int not null default 0,
  created_at   timestamptz not null default now()
);
create table if not exists quiz_attempts (
  id          bigserial primary key,
  quiz_id     int not null references course_quizzes(id) on delete cascade,
  email       text not null,
  score       int not null,
  passed      boolean not null,
  answers     jsonb not null,
  created_at  timestamptz not null default now()
);
create table if not exists course_assignments (
  id           serial primary key,
  course_slug  text not null,
  title        text not null,
  brief        text not null,
  sort         int not null default 0,
  created_at   timestamptz not null default now()
);
create table if not exists assignment_submissions (
  id            bigserial primary key,
  assignment_id int not null references course_assignments(id) on delete cascade,
  email         text not null,
  body          text not null,
  link          text,
  status        text not null default 'submitted',  -- submitted | approved | needs_changes
  feedback      text,
  created_at    timestamptz not null default now(),
  reviewed_at   timestamptz
);

-- Report catalogue additions (inactive and unpriced until the business approves them)
insert into report_types (code, name, summary, delivery, turnaround, needs_partner, active, sort) values
  ('annual-prediction', 'Annual Prediction (Varshaphal) Report', 'Year-ahead reading from your solar return chart and running dashas, written personally by Astrologer Rajat Thakur.', 'expert', 'Prepared personally by Rajat Thakur', false, false, 5)
on conflict (code) do nothing;

-- Proposed membership plans (brief: ₹199 / ₹499 / ₹999 per month) — inactive, prices inactive, benefits to be approved
insert into membership_plans (code, name, summary, benefits, duration_days, active, sort, billing, billing_interval) values
  ('starter',    'Starter',    'Proposed plan — benefits awaiting business approval.', '[]'::jsonb, 30, false, 1, 'recurring', 'monthly'),
  ('premium',    'Premium',    'Proposed plan — benefits awaiting business approval.', '[]'::jsonb, 30, false, 2, 'recurring', 'monthly'),
  ('mentorship', 'Mentorship', 'Proposed plan — benefits awaiting business approval.', '[]'::jsonb, 30, false, 3, 'recurring', 'monthly')
on conflict (code) do nothing;
insert into price_list (key, currency, amount, active) values
  ('membership:starter', 'INR', 199, false), ('membership:premium', 'INR', 499, false), ('membership:mentorship', 'INR', 999, false)
on conflict do nothing;
