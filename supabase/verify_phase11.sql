-- Read-only checks after migrations 012 and 013. Does not reset any data.
do $$
declare v_signature text;
begin
  foreach v_signature in array array[
    'public.save_ward_task_template(uuid,uuid,text,text,integer,text,integer,boolean)',
    'public.save_admission_task_override(uuid,uuid,boolean,integer,text)',
    'public.set_ward_demo_offset(uuid,integer)',
    'public.reset_fictional_ward(uuid)'
  ] loop
    if to_regprocedure(v_signature) is null then raise exception 'Missing Phase 11 RPC: %', v_signature; end if;
    if not has_function_privilege('authenticated', v_signature, 'EXECUTE')
      or has_function_privilege('anon', v_signature, 'EXECUTE')
    then raise exception 'Incorrect Phase 11 RPC grants: %', v_signature; end if;
  end loop;
  if not has_table_privilege('authenticated', 'public.task_templates', 'SELECT')
    or not has_table_privilege('authenticated', 'public.admission_task_overrides', 'SELECT')
    or not has_table_privilege('authenticated', 'public.demo_settings', 'SELECT')
    or not has_table_privilege('authenticated', 'public.admin_rule_events', 'SELECT')
    or has_table_privilege('authenticated', 'public.task_templates', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_table_privilege('authenticated', 'public.admission_task_overrides', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_table_privilege('authenticated', 'public.demo_settings', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_table_privilege('authenticated', 'public.admin_rule_events', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
  then raise exception 'Phase 11 tables must be client read-only'; end if;
end $$;

select w.name as ward, coalesce(d.time_offset_minutes, 0) as demo_offset_minutes,
  (select count(*) from public.task_templates where ward_id = w.id) as template_count,
  (select count(*) from public.admission_task_overrides where ward_id = w.id) as admission_rule_count
from public.wards w left join public.demo_settings d on d.ward_id = w.id;
