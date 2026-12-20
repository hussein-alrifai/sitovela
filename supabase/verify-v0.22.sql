-- V0.12–V0.22 read-only verifier. No customer data or secrets returned.
-- Expect six RLS-enabled private tables, no direct app-role privileges, and zero policies.
select c.relname as table_name,c.relrowsecurity as rls_enabled,
 has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as authenticated_access,
 has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as anon_access,
 has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') as service_access,
 (select count(*) from pg_policy where polrelid=c.oid) as policies
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='sitovela_private' and c.relname in ('admin_audit','site_documents','site_media','site_versions','site_publications','site_publish_events') order by c.relname;
-- 12 scoped definer RPCs: four admin + five builder/media authenticated-only;
-- finalize service-only, two public reads anon/authenticated (no service-role grant).
select p.proname,p.prosecdef,p.proconfig,has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,has_function_privilege('service_role',p.oid,'EXECUTE') as service_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in
 ('sitovela_admin_gate','sitovela_admin_read','sitovela_admin_change_plan','sitovela_admin_change_lead','sitovela_builder_read','sitovela_builder_save','sitovela_builder_publish','sitovela_media_reserve','sitovela_media_remove','sitovela_media_finalize','sitovela_media_resolve','sitovela_site_public') order by p.proname;
-- Expect private bucket, max file bytes 4,000,000, webp only, restrictive all-operations policy.
select id,public,file_size_limit,allowed_mime_types from storage.buckets where id='sitovela-site-media';
select policyname,permissive,roles,cmd,qual,with_check from pg_policies where schemaname='storage' and tablename='objects' and policyname='sitovela_media_server_only';
-- Expect true for both plan guards and unique active site index, private usage false, tenant policies two.
select exists(select 1 from pg_trigger where tgrelid='public.sitovela_workspaces'::regclass and tgname='sitovela_workspace_plan_guard' and tgenabled='O') as team_guard,
 exists(select 1 from pg_trigger where tgrelid='public.sitovela_workspaces'::regclass and tgname='sitovela_site_plan_guard' and tgenabled='O') as site_guard,
 exists(select 1 from pg_index i join pg_class c on c.oid=i.indexrelid where c.relname='sitovela_one_live_site_idx' and i.indisunique and i.indisvalid) as one_live_site,
 has_schema_privilege('authenticated','sitovela_private','USAGE') as private_schema_access,
 (select count(*) from pg_policies where schemaname='public' and tablename in ('sitovela_workspaces','sitovela_websites')) as tenant_policies,
 (select count(*) from sitovela_private.platform_roles where role='super_admin') as assigned_super_admins;
