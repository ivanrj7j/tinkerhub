-- Phase 06 read-only checks. Run after migration 005 and optional history seed.
-- A successful run returns no rows. It sends no invitation or sign-in email.
do $$
declare
  v_shift uuid;
  v_nurse uuid;
  v_plan jsonb;
begin
  if to_regclass('public.shift_assignment_reviews') is null then
    raise exception 'Phase 06 review table is missing';
  end if;
  if not exists (select 1 from pg_class where oid = 'public.shift_assignment_reviews'::regclass and relrowsecurity) then
    raise exception 'Review table RLS is not enabled';
  end if;
  if not has_function_privilege('authenticated', 'public.save_shift_proposal(uuid,jsonb,text)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.confirm_shift_assignments(uuid,jsonb)', 'EXECUTE')
    or has_function_privilege('anon', 'public.confirm_shift_assignments(uuid,jsonb)', 'EXECUTE') then
    raise exception 'Phase 06 RPC grants are incorrect';
  end if;
  if has_function_privilege('authenticated', 'public.validate_shift_plan(uuid,jsonb)', 'EXECUTE') then
    raise exception 'Internal plan validator must not be directly callable by authenticated users';
  end if;

  -- Exercise the complete-plan validator if an open shift with a Nurse exists.
  -- This does not save a proposal or change task ownership.
  select s.id, ss.staff_id into v_shift, v_nurse
  from public.shifts s join public.shift_staff ss on ss.shift_id = s.id
  join public.staff_profiles sp on sp.id = ss.staff_id and sp.role = 'NURSE' and sp.is_active
  where s.status in ('ACTIVE', 'PLANNED') and s.ends_at > now()
    and exists (select 1 from public.bed_assignments ba where ba.ward_id = s.ward_id and ba.assigned_until is null)
  order by s.starts_at desc limit 1;
  if v_shift is not null then
    select jsonb_agg(jsonb_build_object('admission_id', ba.admission_id, 'nurse_id', v_nurse))
      into v_plan from public.bed_assignments ba
    join public.admissions a on a.id = ba.admission_id and a.status = 'ACTIVE'
    where ba.ward_id = (select ward_id from public.shifts where id = v_shift)
      and ba.assigned_until is null;
    perform public.validate_shift_plan(v_shift, v_plan);
    begin
      perform public.validate_shift_plan(v_shift, '[]'::jsonb);
      raise exception 'Incomplete plan was accepted';
    exception when others then
      if sqlerrm = 'Incomplete plan was accepted' then raise; end if;
    end;
  end if;
end $$;
