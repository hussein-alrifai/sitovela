-- Read-only verification. All public/anon/authenticated privilege columns should be false.
select c.relname,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname='sitovela_lead_requests';
select r.role,
 has_table_privilege(r.role,'public.sitovela_lead_requests','SELECT') as can_select,
 has_table_privilege(r.role,'public.sitovela_lead_requests','INSERT') as can_insert,
 has_table_privilege(r.role,'public.sitovela_lead_requests','UPDATE') as can_update,
 has_function_privilege(r.role,'public.sitovela_submit_lead(uuid,uuid,text,text,jsonb,boolean)','EXECUTE') as can_submit
from (values ('anon'),('authenticated'),('service_role')) as r(role);
select status,notification_state,count(*) from public.sitovela_lead_requests group by status,notification_state;
