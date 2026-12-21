-- Read-only. One row; no credentials, customer records or mutations.
with tables as(
 select c.oid,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='sitovela_private' and c.relname in ('qa_cases','qa_attempts') and c.relkind='r'
),rpcs as(
 select p.oid,p.prosecdef,p.proconfig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('sitovela_qa_read','sitovela_qa_record')
), checks as(
 select (select count(*) from tables) private_tables,(select count(*) from rpcs) scoped_rpcs,(select count(*) from sitovela_private.qa_cases) qa_cases,
 coalesce((select bool_and(c.relrowsecurity and not has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='sitovela_private' and c.relkind='r'),false) all_private_tables_locked,
 coalesce((select bool_and(prosecdef and proconfig @> array['search_path=""']::text[] and has_function_privilege('authenticated',oid,'EXECUTE') and not has_function_privilege('anon',oid,'EXECUTE') and not has_function_privilege('service_role',oid,'EXECUTE')) from rpcs),false) functions_scoped,
 exists(select 1 from pg_indexes where schemaname='sitovela_private' and indexname='qa_attempts_pkey') replay_guard,
 exists(select 1 from pg_trigger where tgname='sitovela_growth_plan_guard' and not tgisinternal and tgenabled<>'D') and exists(select 1 from pg_indexes where schemaname='sitovela_private' and indexname='sv52_privacy_open_idx') prior_guards,
 (select count(*) from sitovela_private.release_checks)=10 previous_launch_checks
)
select *,private_tables=2 and scoped_rpcs=2 and qa_cases=41 and all_private_tables_locked and functions_scoped and replay_guard and prior_guards and previous_launch_checks all_checks_passed from checks;
