-- Read-only catalogue inspection. No account data, invitation secrets or mutations.
-- Expect 5 RLS-enabled tables. Authenticated read=true only for workspaces/websites; all writes and anon access=false.
select n.nspname as schema_name,c.relname as table_name,c.relrowsecurity as rls_enabled,
 has_table_privilege('authenticated',c.oid,'SELECT') as authenticated_read,
 has_table_privilege('authenticated',c.oid,'INSERT') or has_table_privilege('authenticated',c.oid,'UPDATE') or has_table_privilege('authenticated',c.oid,'DELETE') or has_table_privilege('authenticated',c.oid,'TRUNCATE') as authenticated_write,
 has_table_privilege('anon',c.oid,'SELECT') or has_table_privilege('anon',c.oid,'INSERT') or has_table_privilege('anon',c.oid,'UPDATE') or has_table_privilege('anon',c.oid,'DELETE') as anon_access
from pg_class c join pg_namespace n on n.oid=c.relnamespace where (n.nspname='public' and c.relname in ('sitovela_workspaces','sitovela_websites','sitovela_memberships','sitovela_invitations')) or (n.nspname='sitovela_private' and c.relname='platform_roles') order by schema_name,table_name;
-- Expect two SELECT-only roles policies on workspace/website; no direct member/invitation/platform privileges.
select schemaname,tablename,policyname,roles,cmd,qual from pg_policies where (schemaname='public' and tablename in ('sitovela_workspaces','sitovela_websites','sitovela_memberships','sitovela_invitations')) or (schemaname='sitovela_private' and tablename='platform_roles') order by tablename,policyname;
-- Expect seven public scoped RPCs with SECURITY DEFINER and empty search_path, authenticated=true, anon/service_role=false.
select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,p.prosecdef as definer,p.proconfig,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,has_function_privilege('service_role',p.oid,'EXECUTE') as service_role_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('sitovela_create_workspace','sitovela_create_website','sitovela_invite_member','sitovela_accept_invitation','sitovela_manage_member','sitovela_revoke_invitation','sitovela_access_snapshot') order by p.proname;
-- Expect 1,3,5 seats respectively. Verify all existing catalogue limits match.
select plan_id,l.* from (values('essential'),('professional'),('business')) p(plan_id) cross join lateral sitovela_private.plan_limits(p.plan_id) l;
-- Expect false for both non-owner schemas and true plan downgrade guard.
select has_schema_privilege('authenticated','sitovela_private','USAGE') as authenticated_private_schema,has_schema_privilege('anon','sitovela_private','USAGE') as anon_private_schema,exists(select 1 from pg_trigger where tgrelid='public.sitovela_workspaces'::regclass and tgname='sitovela_workspace_plan_guard' and tgenabled='O') as downgrade_guard;
