-- Read-only. Exactly one result row. Expect 12, 10 and all booleans true.
with expected_tables(name) as (
 values ('growth_settings'),('merchant_test'),('promotions'),('store_orders'),('store_order_items'),('menu_items'),('blog_posts'),('seo_profiles'),('site_daily_metrics'),('workspace_notifications'),('support_tickets'),('support_messages')
), tbl as (
 select c.oid,c.relrowsecurity from expected_tables e join pg_class c on c.relname=e.name join pg_namespace n on n.oid=c.relnamespace and n.nspname='sitovela_private'
), expected_rpc(name,auth,anon,svc) as (
 values ('sitovela_growth_read',true,false,false),('sitovela_growth_write',true,false,false),('sitovela_support_admin_read',true,false,false),('sitovela_support_admin_change',true,false,false),('sitovela_merchant_prepare',true,false,false),('sitovela_growth_public',true,true,false),('sitovela_store_quote',false,false,true),('sitovela_store_submit',false,false,true),('sitovela_growth_view',false,false,true),('sitovela_merchant_update',false,false,true)
), rpc as (
 select p.oid,p.prosecdef,e.auth,e.anon,e.svc from expected_rpc e join pg_proc p on p.proname=e.name join pg_namespace n on n.oid=p.pronamespace and n.nspname='public'
), checks as (
 select (select count(*) from tbl) as private_tables,
 (select count(*) from rpc) as scoped_rpcs,
 coalesce((select bool_and(relrowsecurity and not has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') and not has_table_privilege('service_role',oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')) from tbl),false) as private_tables_locked,
 coalesce((select bool_and(prosecdef and has_function_privilege('authenticated',oid,'EXECUTE')=auth and has_function_privilege('anon',oid,'EXECUTE')=anon and has_function_privilege('service_role',oid,'EXECUTE')=svc) from rpc),false) as functions_scoped,
 exists(select 1 from pg_trigger where tgname='sitovela_growth_plan_guard' and not tgisinternal and tgenabled<>'D') as order_guard,
 exists(select 1 from pg_trigger where tgname='sitovela_operations_plan_guard' and not tgisinternal and tgenabled<>'D') as previous_plan_guard,
 exists(select 1 from pg_indexes where schemaname='sitovela_private' and indexname='sitovela_slot_active_idx') as unique_booking_guard
) select *,private_tables=12 and scoped_rpcs=10 and private_tables_locked and functions_scoped and order_guard and previous_plan_guard and unique_booking_guard as all_checks_passed from checks;
