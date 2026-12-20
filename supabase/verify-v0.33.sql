-- Read-only verification. Expect 15 rows with RLS true and all access columns false.
select c.relname as table_name,c.relrowsecurity as rls_enabled,
 has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE') as authenticated_access,
 has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE') as anon_access,
 has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE') as service_access
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='sitovela_private' and c.relname in ('managed_projects','customer_domains','crm_contacts','staff_profiles','availability_slots','appointments','product_catalog','stock_events','billing_test','billing_events','fiscal_profiles','invoice_workflow','operations_audit','public_tools','booking_requests') order by c.relname;
-- 12 rows, all security definer. Public reads only resolve_domain and public_tools.
select p.proname,p.prosecdef,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
 has_function_privilege('service_role',p.oid,'EXECUTE') as service_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('sitovela_create_starter','sitovela_operations_read','sitovela_operations_write','sitovela_resolve_domain','sitovela_billing_prepare','sitovela_billing_customer','sitovela_billing_link','sitovela_billing_apply','sitovela_ops_admin_read','sitovela_ops_admin_change','sitovela_public_tools','sitovela_public_booking_request') order by p.proname;
-- Both true. No data rows read.
select exists(select 1 from pg_trigger where tgname='sitovela_operations_plan_guard' and not tgisinternal) as plan_guard,
 exists(select 1 from pg_indexes where schemaname='sitovela_private' and indexname='sitovela_slot_active_idx') as unique_booking_guard;
