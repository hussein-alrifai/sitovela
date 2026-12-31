-- Run after the V1.02 migration. No data is modified.
select
 not exists(select 1 from public.sitovela_websites s left join sitovela_private.site_aliases a on a.website_id=s.id where a.website_id is null) as all_sites_have_address,
 not exists(select 1 from sitovela_private.site_aliases a join sitovela_private.site_alias_history h using(alias)) as no_address_overlap,
 exists(select 1 from pg_trigger where tgname='sitovela_auto_site_alias' and tgrelid='public.sitovela_websites'::regclass and tgenabled<>'D') as automatic_address_trigger,
 (select relrowsecurity from pg_class where oid='sitovela_private.site_alias_history'::regclass) and not has_table_privilege('anon','sitovela_private.site_alias_history','SELECT') and not has_table_privilege('authenticated','sitovela_private.site_alias_history','SELECT') as history_private,
 (not exists(select 1 from public.sitovela_websites s left join sitovela_private.site_aliases a on a.website_id=s.id where a.website_id is null)
 and not exists(select 1 from sitovela_private.site_aliases a join sitovela_private.site_alias_history h using(alias))
 and exists(select 1 from pg_trigger where tgname='sitovela_auto_site_alias' and tgrelid='public.sitovela_websites'::regclass and tgenabled<>'D')
 and (select relrowsecurity from pg_class where oid='sitovela_private.site_alias_history'::regclass)
 and not has_table_privilege('anon','sitovela_private.site_alias_history','SELECT')
 and not has_table_privilege('authenticated','sitovela_private.site_alias_history','SELECT')
 and has_function_privilege('anon','public.sitovela_site_public_address(text)','EXECUTE')
 and not has_function_privilege('anon','public.sitovela_site_alias_set(uuid,text)','EXECUTE')) as all_checks_passed;
