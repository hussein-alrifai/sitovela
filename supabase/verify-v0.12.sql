-- Read-only verification. No customer data or secrets returned.
-- Expect RLS true, no application-role access and zero policies on the private audit table.
select c.relrowsecurity as rls_enabled,
 has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as authenticated_access,
 has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as anon_access,
 has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as service_access,
 (select count(*) from pg_policy where polrelid=c.oid) as policies
from pg_class c where c.oid=to_regclass('sitovela_private.admin_audit');
-- Expect 4 scoped definer RPCs: authenticated=true, anon/service_role=false, empty search_path.
select p.proname,p.prosecdef,p.proconfig,has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,has_function_privilege('service_role',p.oid,'EXECUTE') as service_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('sitovela_admin_gate','sitovela_admin_read','sitovela_admin_change_plan','sitovela_admin_change_lead') order by p.proname;
-- Expect private helper access false and original tenant policies 2. Lead availability may be false.
select has_function_privilege('authenticated','sitovela_private.require_admin()','EXECUTE') as helper_access,
 has_schema_privilege('authenticated','sitovela_private','USAGE') as schema_access,
 (select count(*) from pg_policies where schemaname='public' and tablename in ('sitovela_workspaces','sitovela_websites')) as tenant_policies,
 to_regclass('public.sitovela_lead_requests') is not null as leads_available,
 (select count(*) from sitovela_private.platform_roles where role='super_admin') as assigned_super_admins;
