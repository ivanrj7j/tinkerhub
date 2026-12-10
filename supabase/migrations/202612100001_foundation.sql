-- Phase 02: normalized ward coordination schema. Apply in a Supabase project.
-- RLS is enabled on every table with no client policies yet: deny by default.

create table public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  timezone text not null default 'Asia/Kolkata',
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now()
);

create table public.wards (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  name text not null check (btrim(name) <> ''),
  ward_type text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  unique (hospital_id, name),
  unique (id, hospital_id)
);

create table public.beds (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null references public.wards(id) on delete restrict,
  label text not null check (btrim(label) <> ''),
  status text not null default 'AVAILABLE' check (status in ('AVAILABLE', 'OUT_OF_SERVICE')),
  created_at timestamptz not null default now(),
  unique (ward_id, label),
  unique (id, ward_id)
);

create table public.staff_profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  full_name text not null check (btrim(full_name) <> ''),
  role text not null check (role in ('ADMIN', 'DOCTOR', 'NURSE')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, hospital_id)
);

create table public.ward_access (
  staff_id uuid not null,
  ward_id uuid not null,
  hospital_id uuid not null,
  granted_at timestamptz not null default now(),
  primary key (staff_id, ward_id),
  foreign key (staff_id, hospital_id) references public.staff_profiles(id, hospital_id) on delete restrict,
  foreign key (ward_id, hospital_id) references public.wards(id, hospital_id) on delete restrict
);

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  full_name text not null check (btrim(full_name) <> ''),
  mrn text not null check (btrim(mrn) <> ''),
  created_at timestamptz not null default now(),
  unique (hospital_id, mrn),
  unique (id, hospital_id)
);

create table public.admissions (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null,
  patient_id uuid not null,
  ward_id uuid not null,
  visit_label text,
  admitted_at timestamptz not null default now(),
  discharged_at timestamptz,
  admission_reason text,
  acuity text not null default 'LOW' check (acuity in ('LOW', 'MED', 'HIGH')),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'DISCHARGED')),
  created_at timestamptz not null default now(),
  check (discharged_at is null or discharged_at >= admitted_at),
  check ((status = 'ACTIVE' and discharged_at is null) or (status = 'DISCHARGED' and discharged_at is not null)),
  foreign key (patient_id, hospital_id) references public.patients(id, hospital_id) on delete restrict,
  foreign key (ward_id, hospital_id) references public.wards(id, hospital_id) on delete restrict,
  unique (id, ward_id)
);

create table public.bed_assignments (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null,
  admission_id uuid not null,
  bed_id uuid not null,
  assigned_from timestamptz not null default now(),
  assigned_until timestamptz,
  recorded_by uuid references public.staff_profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (assigned_until is null or assigned_until > assigned_from),
  foreign key (admission_id, ward_id) references public.admissions(id, ward_id) on delete restrict,
  foreign key (bed_id, ward_id) references public.beds(id, ward_id) on delete restrict
);
create unique index bed_assignments_one_active_bed_per_admission on public.bed_assignments(admission_id) where assigned_until is null;
create unique index bed_assignments_one_active_admission_per_bed on public.bed_assignments(bed_id) where assigned_until is null;

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null references public.wards(id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'PLANNED' check (status in ('PLANNED', 'ACTIVE', 'CLOSED')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (id, ward_id)
);

create table public.shift_staff (
  shift_id uuid not null,
  ward_id uuid not null,
  staff_id uuid not null,
  joined_at timestamptz not null default now(),
  primary key (shift_id, staff_id),
  foreign key (shift_id, ward_id) references public.shifts(id, ward_id) on delete restrict,
  foreign key (staff_id, ward_id) references public.ward_access(staff_id, ward_id) on delete restrict
);

create table public.shift_bed_assignments (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null,
  shift_id uuid not null,
  admission_id uuid not null,
  bed_id uuid not null,
  nurse_id uuid not null,
  assigned_at timestamptz not null default now(),
  ended_at timestamptz,
  confirmed_by uuid references public.staff_profiles(id) on delete restrict,
  check (ended_at is null or ended_at > assigned_at),
  foreign key (shift_id, ward_id) references public.shifts(id, ward_id) on delete restrict,
  foreign key (admission_id, ward_id) references public.admissions(id, ward_id) on delete restrict,
  foreign key (bed_id, ward_id) references public.beds(id, ward_id) on delete restrict,
  foreign key (shift_id, nurse_id) references public.shift_staff(shift_id, staff_id) on delete restrict
);
create unique index shift_bed_assignments_one_active_admission on public.shift_bed_assignments(shift_id, admission_id) where ended_at is null;
create unique index shift_bed_assignments_one_active_bed on public.shift_bed_assignments(shift_id, bed_id) where ended_at is null;

create table public.task_templates (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null references public.wards(id) on delete restrict,
  title text not null check (btrim(title) <> ''),
  category text not null check (btrim(category) <> ''),
  interval_minutes integer check (interval_minutes > 0),
  schedule_times time[],
  priority text not null default 'ROUTINE' check (priority in ('ROUTINE', 'HIGH', 'CRITICAL')),
  estimated_minutes integer not null default 5 check (estimated_minutes > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (num_nonnulls(interval_minutes, schedule_times) = 1),
  unique (id, ward_id)
);

create table public.admission_task_overrides (
  admission_id uuid not null,
  template_id uuid not null,
  ward_id uuid not null,
  is_paused boolean not null default false,
  interval_minutes integer check (interval_minutes > 0),
  schedule_times time[],
  note text,
  updated_at timestamptz not null default now(),
  primary key (admission_id, template_id),
  check (num_nonnulls(interval_minutes, schedule_times) <= 1),
  foreign key (admission_id, ward_id) references public.admissions(id, ward_id) on delete restrict,
  foreign key (template_id, ward_id) references public.task_templates(id, ward_id) on delete restrict
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null,
  admission_id uuid not null,
  shift_id uuid not null,
  template_id uuid,
  title text not null check (btrim(title) <> ''),
  category text not null check (btrim(category) <> ''),
  priority text not null default 'ROUTINE' check (priority in ('ROUTINE', 'HIGH', 'CRITICAL')),
  estimated_minutes integer not null default 5 check (estimated_minutes > 0),
  scheduled_for timestamptz not null,
  due_at timestamptz not null,
  current_owner_id uuid,
  status text not null default 'PENDING' check (status in ('PENDING', 'DONE', 'DELAYED', 'CANCELLED')),
  completed_at timestamptz,
  delayed_at timestamptz,
  delay_reason text,
  created_source text not null default 'TEMPLATE' check (created_source in ('TEMPLATE', 'OVERRIDE', 'MANUAL', 'SEED')),
  created_at timestamptz not null default now(),
  check (status <> 'DONE' or completed_at is not null),
  check (status <> 'DELAYED' or delayed_at is not null),
  foreign key (admission_id, ward_id) references public.admissions(id, ward_id) on delete restrict,
  foreign key (shift_id, ward_id) references public.shifts(id, ward_id) on delete restrict,
  foreign key (template_id, ward_id) references public.task_templates(id, ward_id) on delete restrict,
  foreign key (shift_id, current_owner_id) references public.shift_staff(shift_id, staff_id) on delete restrict
);
create unique index tasks_one_template_occurrence on public.tasks(admission_id, template_id, scheduled_for) where template_id is not null;
create index tasks_by_shift_due on public.tasks(shift_id, due_at);
create index tasks_by_owner_due on public.tasks(current_owner_id, due_at);

create table public.task_events (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete restrict,
  actor_id uuid references public.staff_profiles(id) on delete restrict,
  event_type text not null check (btrim(event_type) <> ''),
  before_state jsonb,
  after_state jsonb,
  occurred_at timestamptz not null default now()
);
create index task_events_by_task_time on public.task_events(task_id, occurred_at);

create table public.cover_requests (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete restrict,
  requested_by uuid not null references public.staff_profiles(id) on delete restrict,
  recipient_id uuid references public.staff_profiles(id) on delete restrict,
  responded_by uuid references public.staff_profiles(id) on delete restrict,
  reason text,
  status text not null default 'OPEN' check (status in ('OPEN', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'EXPIRED')),
  requested_at timestamptz not null default now(),
  responded_at timestamptz,
  check ((status = 'OPEN' and responded_at is null) or status <> 'OPEN')
);
create unique index cover_requests_one_open_per_task on public.cover_requests(task_id) where status = 'OPEN';

create table public.medication_catalog (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  label text not null check (btrim(label) <> ''),
  display_dose text not null check (btrim(display_dose) <> ''),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (hospital_id, label, display_dose),
  unique (id, hospital_id)
);

create table public.medication_requests (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null,
  ward_id uuid not null,
  admission_id uuid not null,
  catalog_id uuid not null,
  requested_by uuid not null,
  requested_at timestamptz not null default now(),
  status text not null default 'PENDING' check (status in ('PENDING', 'RESPONDED', 'CANCELLED')),
  doctor_reply text check (doctor_reply in ('APPROVED', 'REJECTED', 'COMING_NOW', 'SEND_JUNIOR_RESIDENT')),
  responded_by uuid,
  responded_at timestamptz,
  nurse_outcome text check (nurse_outcome in ('ADMINISTERED', 'HELD', 'NOT_ADMINISTERED', 'CANCELLED')),
  outcome_by uuid,
  outcome_at timestamptz,
  check ((doctor_reply is null and responded_by is null and responded_at is null) or (doctor_reply is not null and responded_by is not null and responded_at is not null)),
  check ((nurse_outcome is null and outcome_by is null and outcome_at is null) or (nurse_outcome is not null and outcome_by is not null and outcome_at is not null)),
  foreign key (ward_id, hospital_id) references public.wards(id, hospital_id) on delete restrict,
  foreign key (admission_id, ward_id) references public.admissions(id, ward_id) on delete restrict,
  foreign key (catalog_id, hospital_id) references public.medication_catalog(id, hospital_id) on delete restrict,
  foreign key (requested_by, ward_id) references public.ward_access(staff_id, ward_id) on delete restrict,
  foreign key (responded_by, ward_id) references public.ward_access(staff_id, ward_id) on delete restrict,
  foreign key (outcome_by, ward_id) references public.ward_access(staff_id, ward_id) on delete restrict
);

create table public.medication_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.medication_requests(id) on delete restrict,
  actor_id uuid references public.staff_profiles(id) on delete restrict,
  event_type text not null check (btrim(event_type) <> ''),
  event_data jsonb,
  occurred_at timestamptz not null default now()
);
create index medication_events_by_request_time on public.medication_events(request_id, occurred_at);

create table public.demo_settings (
  ward_id uuid primary key references public.wards(id) on delete restrict,
  time_offset_minutes integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Phase 03 will add reviewed role and ward policies. Until then client access is denied.
alter table public.hospitals enable row level security;
alter table public.wards enable row level security;
alter table public.beds enable row level security;
alter table public.staff_profiles enable row level security;
alter table public.ward_access enable row level security;
alter table public.patients enable row level security;
alter table public.admissions enable row level security;
alter table public.bed_assignments enable row level security;
alter table public.shifts enable row level security;
alter table public.shift_staff enable row level security;
alter table public.shift_bed_assignments enable row level security;
alter table public.task_templates enable row level security;
alter table public.admission_task_overrides enable row level security;
alter table public.tasks enable row level security;
alter table public.task_events enable row level security;
alter table public.cover_requests enable row level security;
alter table public.medication_catalog enable row level security;
alter table public.medication_requests enable row level security;
alter table public.medication_events enable row level security;
alter table public.demo_settings enable row level security;
