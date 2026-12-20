-- OPTIONAL. Do not run now if you have no custom domain.
-- Operator only: first independently verify ownership, exact TXT claim, Vercel attachment,
-- correct DNS and valid HTTPS. This does NOT verify DNS or issue a certificate.
-- Replace all three placeholders: copy from founder operation queue and customer claim.
begin;
do $$
declare
  target uuid := 'REPLACE_WITH_EXACT_DOMAIN_UUID';
  host text := 'REPLACE_WITH_EXACT_VERIFIED_HOSTNAME';
  token text := 'REPLACE_WITH_EXACT_TXT_CLAIM';
  changed uuid;
begin
  if host like '%.vercel.app' or host='vercel.app' or length(token)<>32 then
    raise exception 'verified custom domain and exact TXT claim required';
  end if;
  update sitovela_private.customer_domains as d
  set state='active', approved_at=now()
  where d.id=target and d.hostname=host and d.claim=token and d.state='pending'
    and exists(select 1 from sitovela_private.site_publications p where p.website_id=d.website_id and p.version_id is not null)
  returning d.id into changed;
  if changed is null then raise exception 'No matching pending claim for a published site; no records changed'; end if;
end $$;
commit;
