-- Phase 06: Admin-reviewed shift assignment. Browser clients cannot write
-- the underlying tables directly. Apply after 202612100004_future_task_shift.sql.
begin;

create table public.shift_assignment_reviews (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null,
  shift_id uuid not null,
  proposed_plan jsonb not null,
  basis text not null,
  proposed_by uuid not null references public.staff_profiles(id) on delete restrict,
  proposed_at timestamptz not null default now(),
  confirmed_plan jsonb,
  confirmed_by uuid references public.staff_profiles(id) on delete restrict,
  confirmed_at timestamptz,
  foreign key (shift_id, ward_id) references public.shifts(id, ward_id) on delete restrict,
  check (jsonb_typeof(proposed_plan) = 'array'),
  check (confirmed_plan is null or jsonb_typeof(confirmed_plan) = 'array'),
  check ((confirmed_plan is null and confirmed_by is null and confirmed_at is null)
    or (confirmed_plan is not null and confirmed_by is not null and confirmed_at is not null))
);
create index shift_assignment_reviews_by_shift on public.shift_assignment_reviews(shift_id, proposed_at desc);
alter table public.shift_assignment_reviews enable row level security;
revoke all on public.shift_assignment_reviews from anon, authenticated;
grant select on public.shift_assignment_reviews to authenticated;
create policy shift_assignment_review_read on public.shift_assignment_reviews for select to authenticated
using (public.can_access_ward(ward_id) and public.current_staff_role() = 'ADMIN');

-- The proposal and final edit must cover exactly the currently placed
-- admissions in this ward and use only active Nurses on the selected shift.
create function public.validate_shift_plan(p_shift_id uuid, p_plan jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_ward uuid;
  v_expected integer;
  v_supplied integer;
begin
  select ward_id into v_ward from public.shifts where id = p_shift_id and status in ('ACTIVE', 'PLANNED');
  if v_ward is null or jsonb_typeof(p_plan) is distinct from 'array' then
    raise exception 'A valid shift and complete assignment array are required';
  end if;
  select count(*) into v_expected from public.bed_assignments ba
  join public.admissions a on a.id = ba.admission_id and a.status = 'ACTIVE'
  where ba.ward_id = v_ward and ba.assigned_until is null;
  select count(*) into v_supplied from jsonb_array_elements(p_plan);
  if v_expected = 0 or v_supplied <> v_expected then
    raise exception 'Plan must cover every occupied bed exactly once';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_plan) item
    where jsonb_typeof(item) <> 'object'
      or item->>'admission_id' is null or item->>'nurse_id' is null
      or (select count(*) from jsonb_object_keys(item) k) <> 2
  ) then
    raise exception 'Each plan item requires an admission_id and nurse_id';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_plan) as item(admission_id uuid, nurse_id uuid)
    left join public.bed_assignments ba on ba.admission_id = item.admission_id
      and ba.ward_id = v_ward and ba.assigned_until is null
    left join public.admissions a on a.id = ba.admission_id and a.status = 'ACTIVE'
    left join public.shift_staff ss on ss.shift_id = p_shift_id and ss.staff_id = item.nurse_id
    left join public.staff_profiles sp on sp.id = ss.staff_id and sp.role = 'NURSE' and sp.is_active
    where a.id is null or sp.id is null
  ) or exists (
    select 1 from jsonb_to_recordset(p_plan) as item(admission_id uuid, nurse_id uuid)
    group by admission_id having count(*) > 1
  ) then
    raise exception 'Plan contains an unknown bed, duplicate admission, or unavailable Nurse';
  end if;
end $$;

create function public.save_shift_proposal(p_shift_id uuid, p_proposed jsonb, p_basis text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_ward uuid;
  v_review uuid;
begin
  select s.ward_id into v_ward from public.shifts s
  join public.wards w on w.id = s.ward_id
  join public.staff_profiles sp on sp.hospital_id = w.hospital_id
    and sp.id = v_actor and sp.role = 'ADMIN' and sp.is_active
  where s.id = p_shift_id and s.status in ('ACTIVE', 'PLANNED');
  if v_ward is null then raise exception 'Shift proposal is not permitted' using errcode = '42501'; end if;
  perform public.validate_shift_plan(p_shift_id, p_proposed);
  insert into public.shift_assignment_reviews (ward_id, shift_id, proposed_plan, basis, proposed_by)
  values (v_ward, p_shift_id, p_proposed, left(coalesce(nullif(btrim(p_basis), ''), 'Current task estimates'), 200), v_actor)
  returning id into v_review;
  return v_review;
end $$;

create function public.confirm_shift_assignments(p_review_id uuid, p_confirmed jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_review public.shift_assignment_reviews%rowtype;
  v_now timestamptz := clock_timestamp();
  v_row record;
  v_task record;
begin
  select * into v_review from public.shift_assignment_reviews where id = p_review_id for update;
  if not found or v_review.confirmed_at is not null or not exists (
    select 1 from public.wards w
    join public.staff_profiles sp on sp.hospital_id = w.hospital_id
    where w.id = v_review.ward_id and sp.id = v_actor and sp.role = 'ADMIN' and sp.is_active
  ) then raise exception 'Shift confirmation is not permitted' using errcode = '42501'; end if;
  -- Serialize confirmations for a shift before validating current placements.
  perform 1 from public.shifts where id = v_review.shift_id and status in ('ACTIVE', 'PLANNED') for update;
  if not found then raise exception 'Shift is closed'; end if;
  perform public.validate_shift_plan(v_review.shift_id, v_review.proposed_plan);
  perform public.validate_shift_plan(v_review.shift_id, p_confirmed);

  -- A bed move or discharge since the prior confirmation must not leave a
  -- stale active responsibility that blocks the current bed assignment.
  update public.shift_bed_assignments sba
    set ended_at = greatest(v_now, sba.assigned_at + interval '1 microsecond')
    where sba.shift_id = v_review.shift_id and sba.ended_at is null
      and not exists (
        select 1 from public.bed_assignments ba
        join public.admissions a on a.id = ba.admission_id and a.status = 'ACTIVE'
        where ba.admission_id = sba.admission_id and ba.bed_id = sba.bed_id
          and ba.ward_id = v_review.ward_id and ba.assigned_until is null
      );

  for v_row in
    select item.admission_id, item.nurse_id, ba.bed_id
    from jsonb_to_recordset(p_confirmed) as item(admission_id uuid, nurse_id uuid)
    join public.bed_assignments ba on ba.admission_id = item.admission_id and ba.assigned_until is null
    order by item.admission_id
  loop
    update public.shift_bed_assignments
      set ended_at = greatest(v_now, assigned_at + interval '1 microsecond')
      where shift_id = v_review.shift_id and admission_id = v_row.admission_id and ended_at is null
        and (nurse_id <> v_row.nurse_id or bed_id <> v_row.bed_id);
    if not exists (select 1 from public.shift_bed_assignments
      where shift_id = v_review.shift_id and admission_id = v_row.admission_id and ended_at is null) then
      insert into public.shift_bed_assignments
        (ward_id, shift_id, admission_id, bed_id, nurse_id, confirmed_by, assigned_at)
      values (v_review.ward_id, v_review.shift_id, v_row.admission_id,
        v_row.bed_id, v_row.nurse_id, v_actor, v_now);
    end if;

    for v_task in
      select t.id, t.shift_id, t.current_owner_id from public.tasks t
      where t.admission_id = v_row.admission_id and t.ward_id = v_review.ward_id
        and t.status in ('PENDING', 'DELAYED')
        and t.due_at >= (select starts_at from public.shifts where id = v_review.shift_id)
        and t.due_at < (select ends_at from public.shifts where id = v_review.shift_id)
        and (t.shift_id = v_review.shift_id or t.shift_id is null)
      order by t.id for update
    loop
      if v_task.shift_id is distinct from v_review.shift_id
        or v_task.current_owner_id is distinct from v_row.nurse_id then
        update public.tasks set shift_id = v_review.shift_id, current_owner_id = v_row.nurse_id
          where id = v_task.id;
        insert into public.task_events (task_id, actor_id, event_type, before_state, after_state)
        values (v_task.id, v_actor, 'ASSIGNED',
          jsonb_build_object('shift_id', v_task.shift_id, 'owner_id', v_task.current_owner_id),
          jsonb_build_object('shift_id', v_review.shift_id, 'owner_id', v_row.nurse_id));
      end if;
    end loop;
  end loop;
  update public.shift_assignment_reviews
    set confirmed_plan = p_confirmed, confirmed_by = v_actor, confirmed_at = v_now
    where id = p_review_id;
  return jsonb_build_object('review_id', p_review_id, 'confirmed_at', v_now);
end $$;

revoke all on function public.validate_shift_plan(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.save_shift_proposal(uuid, jsonb, text) from public, anon;
revoke all on function public.confirm_shift_assignments(uuid, jsonb) from public, anon;
grant execute on function public.save_shift_proposal(uuid, jsonb, text) to authenticated;
grant execute on function public.confirm_shift_assignments(uuid, jsonb) to authenticated;

commit;
