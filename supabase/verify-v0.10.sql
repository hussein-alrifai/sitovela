-- Read-only catalogue inspection. No test accounts/rows, secrets or destructive operations.
-- Expect 2 tables, rls_enabled=true; authenticated_can_read=true; all write/anon flags false.
select c.relname as table_name,c.relrowsecurity as rls_enabled,
 has_table_privilege('authenticated',c.oid,'SELECT') as authenticated_can_read,
 has_table_privilege('authenticated',c.oid,'INSERT') or has_table_privilege('authenticated',c.oid,'UPDATE') or has_table_privilege('authenticated',c.oid,'DELETE') as authenticated_can_write,
 has_table_privilege('anon',c.oid,'SELECT') or has_table_privilege('anon',c.oid,'INSERT') or has_table_privilege('anon',c.oid,'UPDATE') or has_table_privilege('anon',c.oid,'DELETE') as anon_has_access
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('sitovela_workspaces','sitovela_websites') order by c.relname;
-- Expect only owner SELECT policies, scoped to authenticated.
select tablename,policyname,roles,cmd,qual,with_check from pg_policies where schemaname='public' and tablename in ('sitovela_workspaces','sitovela_websites') order by tablename,policyname;
-- Expect 2 definer RPCs; proconfig includes empty search_path, authenticated=true, anon=false, service_role=false.
select p.proname,pg_get_function_identity_arguments(p.oid) as arguments,p.prosecdef as definer,p.proconfig,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_can_execute,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_can_execute,
 has_function_privilege('service_role',p.oid,'EXECUTE') as service_role_can_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('sitovela_create_workspace','sitovela_create_website') order by p.proname;
-- Expect foreign keys, unique ownership/request ID, and CHECK constraints.
select c.conrelid::regclass as table_name,c.conname,pg_get_constraintdef(c.oid) as definition from pg_constraint c
where c.conrelid in ('public.sitovela_workspaces'::regclass,'public.sitovela_websites'::regclass) order by c.conrelid::regclass::text,c.conname;
