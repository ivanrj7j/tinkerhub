-- Phase 06 signed-in review setup for the fictional demo hospital.
-- Fill the THREE blank email values in Supabase SQL Editor. Do not save emails
-- or passwords in this repository. This script sends no invitations or email.
-- The three distinct Auth accounts must already exist and be email-confirmed.
-- It sets their demo-hospital roles, grants ward access, prepares two Nurses on
-- a current shift, and adds pending tasks. Repeat runs do not reset task state.
-- Run only after the Phase 02-06 migrations and the Phase 04 admission seed.

do $$
declare
  admin_email text := '';
  nurse_a_email text := '';
  nurse_b_email text := '';
  v_hospital uuid := '00000000-0000-4000-8000-000000000001';
  v_ward uuid := '00000000-0000-4000-8000-000000000002';
  v_person record;
  v_auth_id uuid;
  v_confirmed_at timestamptz;
  v_existing_hospital uuid;
  v_existing_role text;
  v_active boolean;
  v_admin_id uuid;
  v_nurse_a_id uuid;
  v_nurse_b_id uuid;
  v_shift uuid;
  v_bed record;
  v_bed_count integer;
  v_owner uuid;
  v_task_id uuid;
  v_due timestamptz;
  v_title text;
  v_category text;
  v_minutes integer;
  v_new_tasks integer := 0;
  v_new_assignments integer := 0;
  v_inserted integer;
begin
  if btrim(admin_email) = '' or btrim(nurse_a_email) = '' or btrim(nurse_b_email) = '' then
    raise exception 'Fill admin_email, nurse_a_email, and nurse_b_email with three existing Auth account emails';
  end if;
  if lower(btrim(admin_email)) = lower(btrim(nurse_a_email))
    or lower(btrim(admin_email)) = lower(btrim(nurse_b_email))
    or lower(btrim(nurse_a_email)) = lower(btrim(nurse_b_email)) then
    raise exception 'Admin and both Nurses must be three distinct Auth accounts';
  end if;
  if to_regclass('public.shift_assignment_reviews') is null then
    raise exception 'Apply the Phase 06 migration before this setup script';
  end if;
  if not exists (select 1 from public.wards w where w.id = v_ward and w.hospital_id = v_hospital) then
    raise exception 'The Phase 02 fictional hospital and ward must be seeded first';
  end if;

  for v_person in
    select * from (values
      (admin_email, 'Ward Admin', 'ADMIN'),
      (nurse_a_email, 'Nurse A', 'NURSE'),
      (nurse_b_email, 'Nurse B', 'NURSE')
    ) as people(email, display_name, staff_role)
  loop
    select u.id, u.email_confirmed_at into v_auth_id, v_confirmed_at
    from auth.users u where lower(u.email) = lower(btrim(v_person.email)) limit 1;
    if v_auth_id is null then
      raise exception 'No Supabase Auth account exists for the % role email', v_person.staff_role;
    end if;
    if v_confirmed_at is null then
      raise exception 'The % Auth account is not email-confirmed; check the signup settings before proceeding', v_person.staff_role;
    end if;
    select s.hospital_id, s.role, s.is_active
      into v_existing_hospital, v_existing_role, v_active
    from public.staff_profiles s where s.id = v_auth_id;
    if v_existing_hospital is not null and v_existing_hospital <> v_hospital then
      raise exception 'The % account belongs to a different hospital', v_person.staff_role;
    end if;
    if v_active is false then
      raise exception 'The % account has an inactive staff profile', v_person.staff_role;
    end if;
    if v_person.staff_role = 'ADMIN' and v_existing_role = 'NURSE' and exists (
      select 1 from public.tasks t where t.current_owner_id = v_auth_id and t.status in ('PENDING', 'DELAYED')
    ) then
      raise exception 'The selected Admin account still owns Nurse tasks; use a separate Admin Auth account';
    end if;

    insert into public.staff_profiles (id, hospital_id, full_name, role)
    values (v_auth_id, v_hospital, v_person.display_name, v_person.staff_role)
    on conflict (id) do update set role = excluded.role;
    insert into public.ward_access (staff_id, ward_id, hospital_id)
    values (v_auth_id, v_ward, v_hospital)
    on conflict (staff_id, ward_id) do nothing;

    if v_person.staff_role = 'ADMIN' then v_admin_id := v_auth_id;
    elsif v_person.display_name = 'Nurse A' then v_nurse_a_id := v_auth_id;
    else v_nurse_b_id := v_auth_id;
    end if;
  end loop;
  if v_admin_id = v_nurse_a_id or v_admin_id = v_nurse_b_id or v_nurse_a_id = v_nurse_b_id then
    raise exception 'All three role accounts must be distinct';
  end if;

  -- Reuse a current, clean shift when possible. Otherwise create a new one;
  -- never extend an old shift or rewrite its completed history.
  select s.id into v_shift from public.shifts s
  where s.ward_id = v_ward and s.status = 'ACTIVE'
    and s.starts_at <= now() and s.ends_at > now() + interval '3 hours'
    and not exists (
      select 1 from public.shift_staff ss where ss.shift_id = s.id
        and ss.staff_id not in (v_nurse_a_id, v_nurse_b_id)
    )
    and not exists (
      select 1 from public.shift_bed_assignments sba where sba.shift_id = s.id
        and sba.ended_at is null and sba.nurse_id not in (v_nurse_a_id, v_nurse_b_id)
    )
    and not exists (
      select 1 from public.shift_bed_assignments sba where sba.shift_id = s.id
        and sba.ended_at is null and not exists (
          select 1 from public.bed_assignments ba
          join public.admissions a on a.id = ba.admission_id and a.status = 'ACTIVE'
          where ba.admission_id = sba.admission_id and ba.bed_id = sba.bed_id
            and ba.ward_id = v_ward and ba.assigned_until is null
        )
    )
    and not exists (
      select 1 from public.tasks t where t.shift_id = s.id
        and t.status in ('PENDING', 'DELAYED') and t.current_owner_id is not null
        and t.current_owner_id not in (v_nurse_a_id, v_nurse_b_id)
    )
  order by s.starts_at desc limit 1;
  if v_shift is null then
    insert into public.shifts (ward_id, starts_at, ends_at, status)
    values (v_ward, now(), now() + interval '8 hours', 'ACTIVE')
    returning id into v_shift;
  end if;
  insert into public.shift_staff (shift_id, ward_id, staff_id)
  values (v_shift, v_ward, v_nurse_a_id), (v_shift, v_ward, v_nurse_b_id)
  on conflict (shift_id, staff_id) do nothing;

  select count(*) into v_bed_count from public.bed_assignments ba
  join public.admissions a on a.id = ba.admission_id and a.status = 'ACTIVE'
  where ba.ward_id = v_ward and ba.assigned_until is null;
  if v_bed_count < 2 then
    raise exception 'At least two occupied demo beds are needed; run the Phase 04 admission seed';
  end if;

  for v_bed in
    select ba.admission_id, ba.bed_id, b.label,
      row_number() over (order by b.label) as position
    from public.bed_assignments ba
    join public.admissions a on a.id = ba.admission_id and a.status = 'ACTIVE'
    join public.beds b on b.id = ba.bed_id
    where ba.ward_id = v_ward and ba.assigned_until is null
    order by b.label
  loop
    select sba.nurse_id into v_owner from public.shift_bed_assignments sba
    where sba.shift_id = v_shift and sba.admission_id = v_bed.admission_id
      and sba.ended_at is null;
    if v_owner is null then
      v_owner := case when v_bed.position <= ceil(v_bed_count * 0.75)
        then v_nurse_a_id else v_nurse_b_id end;
      insert into public.shift_bed_assignments
        (ward_id, shift_id, admission_id, bed_id, nurse_id)
      values (v_ward, v_shift, v_bed.admission_id, v_bed.bed_id, v_owner);
      v_new_assignments := v_new_assignments + 1;
    elsif v_owner not in (v_nurse_a_id, v_nurse_b_id) then
      raise exception 'A current bed assignment belongs to a different Nurse; choose a clean shift';
    end if;

    v_category := case when v_bed.position % 5 = 0 then 'IV'
      when v_bed.position % 3 = 0 then 'VITALS' else 'MEDICATION' end;
    v_title := case v_category when 'IV' then 'IV check'
      when 'VITALS' then 'Vitals' else 'Medication round' end;
    v_minutes := case v_category when 'IV' then 15
      when 'VITALS' then 10 else 8 end;
    v_due := now() + (15 + v_bed.position::integer * 3) * interval '1 minute';
    v_task_id := md5(v_shift::text || ':phase06-accounts:' || v_bed.admission_id::text)::uuid;
    insert into public.tasks (id, ward_id, admission_id, shift_id, title,
      category, priority, estimated_minutes, scheduled_for, due_at,
      current_owner_id, created_source)
    values (v_task_id, v_ward, v_bed.admission_id, v_shift, v_title,
      v_category, 'ROUTINE', v_minutes, v_due, v_due, v_owner, 'SEED')
    on conflict (id) do nothing;
    get diagnostics v_inserted = row_count;
    v_new_tasks := v_new_tasks + v_inserted;
    if v_inserted = 1 then
      insert into public.task_events (task_id, actor_id, event_type, after_state)
      values (v_task_id, null, 'CREATED',
        jsonb_build_object('status', 'PENDING', 'source', 'SEED',
          'shift_id', v_shift, 'owner_id', v_owner));
    end if;
  end loop;
  raise notice 'Admin and two Nurse profiles are ready. Shift: %. Occupied beds: %. New assignments: %. New tasks: %.',
    v_shift, v_bed_count, v_new_assignments, v_new_tasks;
end $$;
