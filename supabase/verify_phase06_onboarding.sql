-- Read-only checks after migrations 006 and 007. No account or staff record is created.
do $$
declare
  v_table oid := 'public.staff_onboarding_requests'::regclass;
  v_request oid := 'public.request_staff_access(text)'::regprocedure;
  v_approve oid := 'public.approve_staff_access(uuid,text,uuid,uuid)'::regprocedure;
  v_join oid := 'public.add_nurse_to_shift(uuid,uuid)'::regprocedure;
begin
  if not (select relrowsecurity from pg_class where oid = v_table) then
    raise exception 'Onboarding requests must have RLS enabled';
  end if;
  if not exists (select 1 from pg_policies
    where schemaname = 'public' and tablename = 'staff_onboarding_requests'
      and policyname = 'onboarding_request_read') then
    raise exception 'Onboarding read policy is missing';
  end if;
  if has_table_privilege('anon', v_table, 'SELECT')
    or has_table_privilege('authenticated', v_table, 'INSERT')
    or has_table_privilege('authenticated', v_table, 'UPDATE')
    or has_table_privilege('authenticated', v_table, 'DELETE') then
    raise exception 'Onboarding table grants are too broad';
  end if;
  if not has_table_privilege('authenticated', v_table, 'SELECT') then
    raise exception 'Authenticated users need RLS-scoped request reads';
  end if;
  if has_function_privilege('anon', v_request, 'EXECUTE')
    or has_function_privilege('anon', v_approve, 'EXECUTE')
    or has_function_privilege('anon', v_join, 'EXECUTE')
    or not has_function_privilege('authenticated', v_request, 'EXECUTE')
    or not has_function_privilege('authenticated', v_approve, 'EXECUTE')
    or not has_function_privilege('authenticated', v_join, 'EXECUTE') then
    raise exception 'Onboarding RPC grants are incorrect';
  end if;
  if exists (select 1 from pg_proc p where p.oid in (v_request, v_approve, v_join)
    and (not p.prosecdef or not exists (
      select 1 from unnest(coalesce(p.proconfig, array[]::text[])) as cfg(setting)
      where split_part(cfg.setting, '=', 1) = 'search_path'
        and replace(replace(split_part(cfg.setting, '=', 2), '"', ''), chr(39), '') = ''
    ))) then
    raise exception 'Onboarding RPCs require SECURITY DEFINER and an empty search_path';
  end if;
end $$;
