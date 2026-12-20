-- Upgrade from V0.22, additive. No existing records are removed or grants widened.
begin;
create or replace function sitovela_private.validate_site_document(doc jsonb,site uuid,p_plan text,p_default text) returns void
language plpgsql security definer set search_path='' as $$
declare p jsonb;b jsonb;i jsonb; limits record; langs text[]; slugs text[]; k text; ids text[]:='{}'; pair text; pairs text[]:='{}'; blockids text[];
begin
 select * into limits from sitovela_private.plan_limits(p_plan);
 if limits.pages is null or doc is null or octet_length(doc::text)>800000 or not sitovela_private.site_keys(doc,array['schema','template','default_locale','brand','pages']) or doc->'schema' is distinct from '1'::jsonb or not coalesce(doc->>'template' in ('studio','tavola','frame','forma','atelier','terra','forge','pulse'),false) or doc->>'default_locale' is distinct from p_default then raise exception 'invalid document' using errcode='22023';end if;
 if not sitovela_private.site_keys(doc->'brand',array['name','tagline','logo','accent','palette','font','radius']) or not sitovela_private.site_text(doc->'brand'->'name',120,1) or not sitovela_private.site_text(doc->'brand'->'tagline',180) or not sitovela_private.site_media_value(doc->'brand'->'logo')
  or not coalesce(doc->'brand'->>'accent' ~ '^#[0-9a-fA-F]{6}$',false) or not coalesce(doc->'brand'->>'palette' in ('light','warm','dark'),false) or not coalesce(doc->'brand'->>'font' in ('sans','serif'),false) or not coalesce(doc->'brand'->>'radius' in ('sharp','soft','round'),false) then raise exception 'invalid branding' using errcode='22023';end if;
 if jsonb_typeof(doc->'pages') is distinct from 'array' or jsonb_array_length(doc->'pages') not between 1 and 150 then raise exception 'invalid pages' using errcode='22023';end if;
 for p in select value from jsonb_array_elements(doc->'pages') loop
  if not sitovela_private.site_keys(p,array['id','slug','locale','title','description','nav','blocks']) or not sitovela_private.site_uuid(p->'id') or p->>'id'=any(ids)
   or not coalesce(p->>'slug' ~ '^[a-z0-9]+(-[a-z0-9]+)*$',false) or char_length(p->>'slug')>60 or not coalesce(p->>'locale' in ('it','en','fr','de','es'),false) or not sitovela_private.site_text(p->'title',100,1) or not sitovela_private.site_text(p->'description',160) or jsonb_typeof(p->'nav') is distinct from 'boolean' or jsonb_typeof(p->'blocks') is distinct from 'array' or jsonb_array_length(p->'blocks') not between 1 and 18 then raise exception 'invalid page' using errcode='22023';end if;
  pair:=(p->>'locale')||':'||(p->>'slug');if pair=any(pairs) then raise exception 'duplicate page' using errcode='22023';end if;pairs:=array_append(pairs,pair);ids:=array_append(ids,p->>'id');blockids:='{}';
  for b in select value from jsonb_array_elements(p->'blocks') loop
   if not sitovela_private.site_keys(b,array['id','kind','title','body','media','alt','action_label','action_href','items','layout']) or not sitovela_private.site_uuid(b->'id') or b->>'id'=any(blockids)
    or not coalesce(b->>'kind' in ('hero','gallery','services','prices','testimonials','team','faq','map','hours','contact','products','booking','menu','cta','text'),false) or not sitovela_private.site_text(b->'title',140,1) or not sitovela_private.site_text(b->'body',2000) or not sitovela_private.site_media_value(b->'media') or not sitovela_private.site_text(b->'alt',180) or not sitovela_private.site_text(b->'action_label',60)
    or not sitovela_private.site_text(b->'action_href',500) or not coalesce((b->>'action_href'='' or b->>'action_href' ~ '^page:[a-z0-9]+(-[a-z0-9]+)*$' or b->>'action_href' ~ '^https://[a-zA-Z0-9][a-zA-Z0-9.-]*(:[0-9]{1,5})?(/[^[:space:]<>"\\]*)?$'),false)
    or (b->>'action_label'='')<>(b->>'action_href'='') or not coalesce(b->>'layout' in ('auto','split','stack'),false) or jsonb_typeof(b->'items') is distinct from 'array' or jsonb_array_length(b->'items')>12 then raise exception 'invalid block' using errcode='22023';end if;
   if b->'media'<>'null'::jsonb and b->>'alt'='' then raise exception 'image alt required' using errcode='22023';end if;blockids:=array_append(blockids,b->>'id');
   for i in select value from jsonb_array_elements(b->'items') loop
    if not sitovela_private.site_keys(i,array['title','body','detail','note','media','alt']) or not sitovela_private.site_text(i->'title',120,1) or not sitovela_private.site_text(i->'body',700) or not sitovela_private.site_text(i->'detail',120) or not sitovela_private.site_text(i->'note',240) or not sitovela_private.site_media_value(i->'media') or not sitovela_private.site_text(i->'alt',180) or (i->'media'<>'null'::jsonb and i->>'alt'='') then raise exception 'invalid block item' using errcode='22023';end if;
   end loop;
  end loop;
 end loop;
 select array_agg(distinct item->>'locale'),array_agg(distinct item->>'slug') into langs,slugs from jsonb_array_elements(doc->'pages') as x(item);
 if cardinality(langs)>limits.site_languages or cardinality(slugs)>limits.pages then raise exception 'plan page/language limit' using errcode='23514';end if;
 if not p_default=any(langs) then raise exception 'default language required' using errcode='22023';end if;
 foreach k in array langs loop if not (k||':home')=any(pairs) then raise exception 'home required for every language' using errcode='22023';end if;end loop;
 -- Every referenced image must be a ready, immutable asset belonging to the exact site.
 if exists(select 1 from sitovela_private.site_media_ids(doc) as m(id) where not exists(select 1 from sitovela_private.site_media a where a.id=m.id and a.website_id=site and a.state='ready')) then raise exception 'media unavailable' using errcode='23514';end if;
end;$$;

-- V0.24: creation and initial document save are a single atomic operation.
create or replace function public.sitovela_create_starter(p_workspace uuid,p_request uuid,p_name text,p_locale text,p_document jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare s uuid; existing jsonb;
begin
 s:=public.sitovela_create_website(p_workspace,p_request,p_name,p_locale);
 select document into existing from sitovela_private.site_documents where website_id=s;
 if existing is null then perform public.sitovela_builder_save(s,0,p_document);
 elsif existing->>'template' is distinct from p_document->>'template' then raise exception 'request changed' using errcode='40001';end if;
 return s;
end;$$;
-- V0.25/26: managed onboarding and manually approved domain mapping.
create table if not exists sitovela_private.managed_projects(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 website_id uuid not null, brief text not null check(length(brief) between 1 and 2000), state text not null default 'requested' check(state in ('requested','accepted','in_progress','review','complete','cancelled')),
 created_at timestamptz not null default now(), foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,
 unique(website_id));
create table if not exists sitovela_private.customer_domains(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict, website_id uuid not null,
 hostname text not null unique check(length(hostname) between 4 and 253 and hostname ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$' and hostname not like '%.vercel.app'),
 claim text not null default replace(gen_random_uuid()::text,'-','') check(length(claim)=32), state text not null default 'pending' check(state in ('pending','active','disabled')),
 created_at timestamptz not null default now(), approved_at timestamptz, foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.crm_contacts(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 name text not null check(length(name) between 1 and 120),email text not null default '' check(length(email)<=254),phone text not null default '' check(length(phone)<=40),
 notes text not null default '' check(length(notes)<=600),state text not null default 'lead' check(state in ('lead','customer','archived')),
 created_at timestamptz not null default now(),unique(workspace_id,id));
create table if not exists sitovela_private.staff_profiles(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 name text not null check(length(name) between 1 and 100), active boolean not null default true,
 user_id uuid references auth.users(id) on delete restrict, created_at timestamptz not null default now(),unique(workspace_id,id));
create table if not exists sitovela_private.availability_slots(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 staff_id uuid not null,start_at timestamptz not null,end_at timestamptz not null,service text not null check(length(service) between 1 and 120),
 enabled boolean not null default true,created_at timestamptz not null default now(),check(end_at>start_at and end_at-start_at<=interval '8 hours'),
 unique(workspace_id,id),foreign key(workspace_id,staff_id) references sitovela_private.staff_profiles(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.appointments(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 slot_id uuid not null, contact_id uuid not null, state text not null default 'confirmed' check(state in ('confirmed','completed','cancelled')),
 created_at timestamptz not null default now(),foreign key(workspace_id,slot_id) references sitovela_private.availability_slots(workspace_id,id) on delete restrict,
 foreign key(workspace_id,contact_id) references sitovela_private.crm_contacts(workspace_id,id) on delete restrict);
create unique index if not exists sitovela_slot_active_idx on sitovela_private.appointments(slot_id) where state in ('confirmed','completed');
create table if not exists sitovela_private.product_catalog(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 sku text not null check(sku ~ '^[A-Z0-9_-]{1,40}$'),name text not null check(length(name) between 1 and 120),
 description text not null default '' check(length(description)<=1000),price_cents integer not null check(price_cents between 0 and 100000000),
 stock integer not null default 0 check(stock between 0 and 1000000),active boolean not null default true,
 touched_at timestamptz not null default now(),unique(workspace_id,sku),unique(workspace_id,id));
create table if not exists sitovela_private.stock_events(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,product_id uuid not null,
 delta integer not null check(delta<>0),after_stock integer not null check(after_stock>=0),reason text not null check(length(reason) between 1 and 160),
 actor uuid not null,created_at timestamptz not null default now(),foreign key(workspace_id,product_id) references sitovela_private.product_catalog(workspace_id,id) on delete restrict);
-- V0.27/28 test subscription ledger: Stripe owns payment state; development plan assignment is independent.
create table if not exists sitovela_private.billing_test(
 workspace_id uuid primary key references public.sitovela_workspaces(id) on delete restrict,
 request_id uuid not null unique default gen_random_uuid(), plan text not null check(plan in ('essential','professional','business')),
 period text not null check(period in ('monthly','annual')), state text not null default 'checkout_pending' check(state in ('checkout_pending','checkout_created','active','trialing','past_due','unpaid','cancelled','incomplete','paused')),
 session_id text unique, customer_id text unique,subscription_id text unique, last_event_at bigint not null default 0,last_event_id text,updated_at timestamptz not null default now());
create table if not exists sitovela_private.billing_events(
 event_id text primary key,workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 event_type text not null,event_at bigint not null,created_at timestamptz not null default now());
-- V0.29: non-fiscal, operator-reviewed data preparation only, no SdI submission.
create table if not exists sitovela_private.fiscal_profiles(
 workspace_id uuid primary key references public.sitovela_workspaces(id) on delete restrict,
 legal_name text not null check(length(legal_name) between 1 and 150),vat text not null check(length(vat)<=30),tax_code text not null check(length(tax_code)<=30),
 address text not null check(length(address) between 1 and 220),postal_code text not null check(length(postal_code)<=12),city text not null check(length(city)<=100),
 country text not null check(country ~ '^[A-Z]{2}$'),recipient_code text not null check(length(recipient_code)<=7),pec text not null check(length(pec)<=254),
 updated_at timestamptz not null default now());
create table if not exists sitovela_private.invoice_workflow(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 reference text not null check(length(reference) between 1 and 120),amount_cents integer not null check(amount_cents between 0 and 100000000),description text not null check(length(description) between 1 and 200),
 state text not null default 'draft' check(state in ('draft','reviewed','exported')),profile_snapshot jsonb not null,created_at timestamptz not null default now());
do $$declare t text;begin foreach t in array array['managed_projects','customer_domains','crm_contacts','staff_profiles','availability_slots','appointments','product_catalog','stock_events','billing_test','billing_events','fiscal_profiles','invoice_workflow'] loop
 execute format('alter table sitovela_private.%I enable row level security',t);
 execute format('revoke all on table sitovela_private.%I from public,anon,authenticated,service_role',t);
end loop;end$$;
-- Public tools are explicit opt-ins on already published sites.
create table if not exists sitovela_private.public_tools(
 website_id uuid primary key,workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 bookings boolean not null default false,catalog boolean not null default false,
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.booking_requests(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 website_id uuid not null,slot_id uuid not null,request_id uuid not null unique,
 guest_name text not null check(length(guest_name) between 1 and 120),guest_email text not null check(length(guest_email) between 3 and 254),
 state text not null default 'pending' check(state in ('pending','accepted','declined')),created_at timestamptz not null default now(),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,
 foreign key(workspace_id,slot_id) references sitovela_private.availability_slots(workspace_id,id) on delete restrict);
alter table sitovela_private.public_tools enable row level security;
alter table sitovela_private.booking_requests enable row level security;
revoke all on sitovela_private.public_tools,sitovela_private.booking_requests from public,anon,authenticated,service_role;
-- All workspace operations lock the workspace and rederive verified membership; AAL2 for mutations and billing reads.
create or replace function sitovela_private.business_gate(w uuid,m text,write boolean) returns text
language plpgsql security definer set search_path='' as $$
declare r text;p text;
begin
 if sitovela_private.verified_caller() is null then raise exception 'denied' using errcode='42501';end if;
 if write then select plan_id into p from public.sitovela_workspaces where id=w for update;
 else select plan_id into p from public.sitovela_workspaces where id=w;end if;
 r:=sitovela_private.workspace_role(w);
 if p is null or r is null then raise exception 'denied' using errcode='42501';end if;
 if m='billing' or m='fiscal' then
  if r<>'owner' or not sitovela_private.aal2() then raise exception 'denied' using errcode='42501';end if;
 elsif m in ('managed','domains','crm','bookings','staff','products') then
  if r not in ('owner','business_admin') or (write and not sitovela_private.aal2()) then raise exception 'denied' using errcode='42501';end if;
  if (m in ('bookings','staff') and p not in ('professional','business')) or (m='products' and p<>'business') then raise exception 'plan required' using errcode='42501';end if;
 else raise exception 'unknown module' using errcode='22023';end if;
 return p;
end;$$;
create or replace function public.sitovela_operations_read(w uuid,m text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare p text; result jsonb;
begin
 p:=sitovela_private.business_gate(w,m,false);
 case m
 when 'managed' then select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]') into result from sitovela_private.managed_projects x where workspace_id=w;
 when 'domains' then select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]') into result from sitovela_private.customer_domains x where workspace_id=w;
 when 'crm' then select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]') into result from sitovela_private.crm_contacts x where workspace_id=w;
 when 'staff' then select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]') into result from sitovela_private.staff_profiles x where workspace_id=w;
 when 'bookings' then select jsonb_build_object('slots',coalesce((select jsonb_agg(to_jsonb(x) order by x.start_at) from sitovela_private.availability_slots x where workspace_id=w),'[]'),'appointments',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from sitovela_private.appointments x where workspace_id=w),'[]'),'requests',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from sitovela_private.booking_requests x where workspace_id=w),'[]'),'public_tools',coalesce((select jsonb_agg(to_jsonb(x)) from sitovela_private.public_tools x where workspace_id=w),'[]'),'staff',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'active',active)) from sitovela_private.staff_profiles where workspace_id=w),'[]'),'contacts',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'state',state)) from sitovela_private.crm_contacts where workspace_id=w),'[]')) into result;
 when 'products' then select jsonb_build_object('products',coalesce((select jsonb_agg(to_jsonb(x) order by x.name) from sitovela_private.product_catalog x where workspace_id=w),'[]'),'public_tools',coalesce((select jsonb_agg(to_jsonb(x)) from sitovela_private.public_tools x where workspace_id=w),'[]'),'movements',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (select * from sitovela_private.stock_events where workspace_id=w order by created_at desc limit 100) x),'[]')) into result;
 when 'billing' then select coalesce((select to_jsonb(x)-'customer_id'-'subscription_id'-'session_id' from sitovela_private.billing_test x where workspace_id=w),'null') into result;
 when 'fiscal' then select jsonb_build_object('profile',(select to_jsonb(x) from sitovela_private.fiscal_profiles x where workspace_id=w),'drafts',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from sitovela_private.invoice_workflow x where workspace_id=w),'[]')) into result;
 end case;
 return jsonb_build_object('module',m,'plan',p,'data',result);
end;$$;
-- Fixed operation list, no dynamic SQL or direct user writes. Bounds maintained per tenant.
create or replace function public.sitovela_operations_write(w uuid,m text,op text,v jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare p text;out_id uuid;target uuid;staff uuid;start_time timestamptz;end_time timestamptz;qty integer;after_qty integer;actor uuid:=sitovela_private.verified_caller();profile jsonb;
begin
 p:=sitovela_private.business_gate(w,m,true);
 if v is null or jsonb_typeof(v)<>'object' or octet_length(v::text)>10000 then raise exception 'invalid data' using errcode='22023';end if;
 if m in ('bookings','products') and op='public_tool' then
  if not sitovela_private.site_keys(v,array['site','enabled']) or not sitovela_private.site_uuid(v->'site') or jsonb_typeof(v->'enabled') is distinct from 'boolean' or not exists(select 1 from public.sitovela_websites where workspace_id=w and id=(v->>'site')::uuid) then raise exception 'invalid' using errcode='22023';end if;
  insert into sitovela_private.public_tools(workspace_id,website_id,bookings,catalog) values(w,(v->>'site')::uuid,m='bookings' and (v->>'enabled')::boolean,m='products' and (v->>'enabled')::boolean)
  on conflict(website_id) do update set bookings=case when m='bookings' then excluded.bookings else public_tools.bookings end,catalog=case when m='products' then excluded.catalog else public_tools.catalog end returning website_id into out_id;
 elsif m='bookings' and op='request_decision' then
  select slot_id into target from sitovela_private.booking_requests where workspace_id=w and id=(v->>'id')::uuid and state='pending' for update;
  if target is null or not coalesce(v->>'state' in ('accepted','declined'),false) then raise exception 'request invalid' using errcode='40001';end if;
  if v->>'state'='accepted' then
   if not exists(select 1 from sitovela_private.availability_slots a join sitovela_private.staff_profiles f on f.id=a.staff_id where a.id=target and a.workspace_id=w and a.enabled and a.start_at>now() and f.active) then raise exception 'slot unavailable' using errcode='23514';end if;
   if (select count(*) from sitovela_private.crm_contacts where workspace_id=w)>=500 or (select count(*) from sitovela_private.appointments where workspace_id=w)>=1500 then raise exception 'limit' using errcode='23514';end if;
   insert into sitovela_private.crm_contacts(workspace_id,name,email,state) select w,guest_name,guest_email,'customer' from sitovela_private.booking_requests where id=(v->>'id')::uuid returning id into staff;
   insert into sitovela_private.appointments(workspace_id,slot_id,contact_id) values(w,target,staff);
  end if;
  update sitovela_private.booking_requests set state=v->>'state' where workspace_id=w and id=(v->>'id')::uuid returning id into out_id;
 elsif m='managed' and op='create' then
  if not sitovela_private.site_keys(v,array['site','brief']) or not sitovela_private.site_uuid(v->'site') or not sitovela_private.site_text(v->'brief',2000,1) then raise exception 'invalid' using errcode='22023';end if;
  insert into sitovela_private.managed_projects(workspace_id,website_id,brief) values(w,(v->>'site')::uuid,v->>'brief') returning id into out_id;
 elsif m='managed' and op='cancel' then
  update sitovela_private.managed_projects set state='cancelled' where workspace_id=w and id=(v->>'id')::uuid and state='requested' returning id into out_id;
 elsif m='domains' and op='create' then
  if not sitovela_private.site_keys(v,array['site','hostname']) or not sitovela_private.site_uuid(v->'site') or not sitovela_private.site_text(v->'hostname',253,4) or (select count(*) from sitovela_private.customer_domains where workspace_id=w)>=5 then raise exception 'invalid/limit' using errcode='23514';end if;
  insert into sitovela_private.customer_domains(workspace_id,website_id,hostname) values(w,(v->>'site')::uuid,lower(v->>'hostname')) returning id into out_id;
 elsif m='domains' and op='disable' then
  update sitovela_private.customer_domains set state='disabled' where workspace_id=w and id=(v->>'id')::uuid and state<>'disabled' returning id into out_id;
 elsif m='crm' and op in ('create','edit') then
  if not sitovela_private.site_text(v->'name',120,1) or not sitovela_private.site_text(v->'email',254) or not sitovela_private.site_text(v->'phone',40) or not sitovela_private.site_text(v->'notes',600) or not coalesce(v->>'state' in ('lead','customer','archived'),false) then raise exception 'invalid' using errcode='22023';end if;
  if op='create' then
   if (select count(*) from sitovela_private.crm_contacts where workspace_id=w)>=500 then raise exception 'limit' using errcode='23514';end if;
   insert into sitovela_private.crm_contacts(workspace_id,name,email,phone,notes,state) values(w,v->>'name',v->>'email',v->>'phone',v->>'notes',v->>'state') returning id into out_id;
  else update sitovela_private.crm_contacts set name=v->>'name',email=v->>'email',phone=v->>'phone',notes=v->>'notes',state=v->>'state' where workspace_id=w and id=(v->>'id')::uuid returning id into out_id;end if;
 elsif m='staff' and op='create' then
  if not sitovela_private.site_text(v->'name',100,1) or (select count(*) from sitovela_private.staff_profiles where workspace_id=w)>=30 then raise exception 'invalid/limit' using errcode='23514';end if;
  insert into sitovela_private.staff_profiles(workspace_id,name) values(w,v->>'name') returning id into out_id;
 elsif m='staff' and op='disable' then
  target:=(v->>'id')::uuid;
  if exists(select 1 from sitovela_private.availability_slots s join sitovela_private.appointments a on a.slot_id=s.id where s.staff_id=target and s.workspace_id=w and a.state='confirmed' and s.end_at>now()) then raise exception 'future appointment' using errcode='23514';end if;
  update sitovela_private.staff_profiles set active=false where workspace_id=w and id=target returning id into out_id;
  update sitovela_private.availability_slots set enabled=false where workspace_id=w and staff_id=target and start_at>now();
 elsif m='bookings' and op='slot' then
  staff:=(v->>'staff')::uuid;start_time:=(v->>'start')::timestamptz;end_time:=(v->>'end')::timestamptz;
  if not exists(select 1 from sitovela_private.staff_profiles where workspace_id=w and id=staff and active) or not sitovela_private.site_text(v->'service',120,1) or start_time<now() or end_time>now()+interval '366 days' or end_time<=start_time or end_time-start_time>interval '8 hours' or (select count(*) from sitovela_private.availability_slots where workspace_id=w)>=1000 then raise exception 'invalid slot' using errcode='23514';end if;
  if exists(select 1 from sitovela_private.availability_slots where workspace_id=w and staff_id=staff and enabled and start_at<end_time and end_at>start_time) then raise exception 'slot overlap' using errcode='23514';end if;
  insert into sitovela_private.availability_slots(workspace_id,staff_id,start_at,end_at,service) values(w,staff,start_time,end_time,v->>'service') returning id into out_id;
 elsif m='bookings' and op='book' then
  if not exists(select 1 from sitovela_private.availability_slots s join sitovela_private.staff_profiles f on f.id=s.staff_id where s.workspace_id=w and s.id=(v->>'slot')::uuid and s.enabled and s.start_at>now() and f.active) or not exists(select 1 from sitovela_private.crm_contacts where workspace_id=w and id=(v->>'contact')::uuid and state<>'archived') then raise exception 'invalid' using errcode='23514';end if;
  if (select count(*) from sitovela_private.appointments where workspace_id=w)>=1500 then raise exception 'limit' using errcode='23514';end if;
  insert into sitovela_private.appointments(workspace_id,slot_id,contact_id) values(w,(v->>'slot')::uuid,(v->>'contact')::uuid) returning id into out_id;
 elsif m='bookings' and op='status' then
  if v->>'state' not in ('cancelled','completed') then raise exception 'invalid' using errcode='22023';end if;
  update sitovela_private.appointments set state=v->>'state' where workspace_id=w and id=(v->>'id')::uuid and state='confirmed' returning id into out_id;
 elsif m='bookings' and op='disable_slot' then
  if exists(select 1 from sitovela_private.appointments where workspace_id=w and slot_id=(v->>'id')::uuid and state in ('confirmed','completed')) then raise exception 'appointment exists' using errcode='23514';end if;
  update sitovela_private.availability_slots set enabled=false where workspace_id=w and id=(v->>'id')::uuid returning id into out_id;
 elsif m='products' and op in ('create','edit') then
  if not sitovela_private.site_text(v->'sku',40,1) or not sitovela_private.site_text(v->'name',120,1) or not sitovela_private.site_text(v->'description',1000) or jsonb_typeof(v->'price_cents') is distinct from 'number' or (v->>'price_cents')::numeric<>trunc((v->>'price_cents')::numeric) or jsonb_typeof(v->'active') is distinct from 'boolean' then raise exception 'invalid' using errcode='22023';end if;
  if op='create' then
   if (select count(*) from sitovela_private.product_catalog where workspace_id=w)>=100 then raise exception 'product cap' using errcode='23514';end if;
   insert into sitovela_private.product_catalog(workspace_id,sku,name,description,price_cents,active) values(w,upper(v->>'sku'),v->>'name',v->>'description',(v->>'price_cents')::integer,(v->>'active')::boolean) returning id into out_id;
  else update sitovela_private.product_catalog set sku=upper(v->>'sku'),name=v->>'name',description=v->>'description',price_cents=(v->>'price_cents')::integer,active=(v->>'active')::boolean,touched_at=now() where workspace_id=w and id=(v->>'id')::uuid returning id into out_id;end if;
 elsif m='products' and op='stock' then
  if jsonb_typeof(v->'delta') is distinct from 'number' or (v->>'delta')::numeric<>trunc((v->>'delta')::numeric) or not sitovela_private.site_text(v->'reason',160,1) then raise exception 'invalid' using errcode='22023';end if;
  qty:=(v->>'delta')::integer;
  if qty=0 or qty not between -1000000 and 1000000 or (select count(*) from sitovela_private.stock_events where workspace_id=w)>=10000 then raise exception 'invalid' using errcode='22023';end if;
  update sitovela_private.product_catalog set stock=stock+qty,touched_at=now() where workspace_id=w and id=(v->>'id')::uuid and stock+qty between 0 and 1000000 returning id,stock into out_id,after_qty;
  if out_id is not null then insert into sitovela_private.stock_events(workspace_id,product_id,delta,after_stock,reason,actor) values(w,out_id,qty,after_qty,v->>'reason',actor);end if;
 elsif m='fiscal' and op='profile' then
  if not sitovela_private.site_keys(v,array['legal_name','vat','tax_code','address','postal_code','city','country','recipient_code','pec']) then raise exception 'invalid' using errcode='22023';end if;
  insert into sitovela_private.fiscal_profiles(workspace_id,legal_name,vat,tax_code,address,postal_code,city,country,recipient_code,pec)
  values(w,v->>'legal_name',v->>'vat',v->>'tax_code',v->>'address',v->>'postal_code',v->>'city',v->>'country',v->>'recipient_code',v->>'pec')
  on conflict(workspace_id) do update set legal_name=excluded.legal_name,vat=excluded.vat,tax_code=excluded.tax_code,address=excluded.address,postal_code=excluded.postal_code,city=excluded.city,country=excluded.country,recipient_code=excluded.recipient_code,pec=excluded.pec,updated_at=now() returning workspace_id into out_id;
 elsif m='fiscal' and op='draft' then
  select to_jsonb(x)-'workspace_id'-'updated_at' into profile from sitovela_private.fiscal_profiles x where workspace_id=w;
  if profile is null or not sitovela_private.site_text(v->'reference',120,1) or not sitovela_private.site_text(v->'description',200,1) or jsonb_typeof(v->'amount_cents') is distinct from 'number' or (v->>'amount_cents')::numeric<>trunc((v->>'amount_cents')::numeric) or (select count(*) from sitovela_private.invoice_workflow where workspace_id=w)>=200 then raise exception 'invalid/limit' using errcode='23514';end if;
  insert into sitovela_private.invoice_workflow(workspace_id,reference,description,amount_cents,profile_snapshot) values(w,v->>'reference',v->>'description',(v->>'amount_cents')::integer,profile) returning id into out_id;
 elsif m='fiscal' and op='review' then
  update sitovela_private.invoice_workflow set state='reviewed' where workspace_id=w and id=(v->>'id')::uuid and state='draft' returning id into out_id;
 elsif m='fiscal' and op='export' then
  update sitovela_private.invoice_workflow set state='exported' where workspace_id=w and id=(v->>'id')::uuid and state in ('reviewed','exported') returning id into out_id;
 else raise exception 'invalid operation' using errcode='22023';end if;
 if out_id is null then raise exception 'not available' using errcode='42501';end if;
 return out_id;
end;$$;
-- Only externally verified and explicitly activated domains resolve; no arbitrary host maps.
create or replace function public.sitovela_resolve_domain(p_host text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('site',d.website_id,'locale',s.default_locale) from sitovela_private.customer_domains d join public.sitovela_websites s on s.id=d.website_id join sitovela_private.site_publications p on p.website_id=s.id
 where d.hostname=p_host and d.state='active' and d.approved_at is not null and p.version_id is not null
$$;
-- Operator approval is deliberately not exposed to application/customer roles.
-- Extend plan guard to refuse downgrade that would strand operational resources.
create or replace function sitovela_private.operations_plan_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.plan_id is distinct from new.plan_id then
  if new.plan_id<>'business' and exists(select 1 from sitovela_private.product_catalog where workspace_id=new.id and active) then raise exception 'active product catalog' using errcode='23514';end if;
  if new.plan_id='essential' and exists(select 1 from sitovela_private.availability_slots where workspace_id=new.id and enabled and start_at>now()) then raise exception 'active booking slots' using errcode='23514';end if;
 end if;
 return new;
end;$$;
drop trigger if exists sitovela_operations_plan_guard on public.sitovela_workspaces;
create trigger sitovela_operations_plan_guard before update of plan_id on public.sitovela_workspaces for each row execute function sitovela_private.operations_plan_guard();
create or replace function public.sitovela_billing_prepare(w uuid,p_plan text,p_period text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare b sitovela_private.billing_test%rowtype;
begin
 perform sitovela_private.business_gate(w,'billing',true);
 if p_plan not in ('essential','professional','business') or p_period not in ('monthly','annual') then raise exception 'invalid' using errcode='22023';end if;
 select * into b from sitovela_private.billing_test where workspace_id=w;
 if not found then
  insert into sitovela_private.billing_test(workspace_id,plan,period) values(w,p_plan,p_period) returning * into b;
 elsif b.state='cancelled' then
  update sitovela_private.billing_test set request_id=gen_random_uuid(),plan=p_plan,period=p_period,state='checkout_pending',session_id=null,subscription_id=null,last_event_at=0,last_event_id=null,updated_at=now() where workspace_id=w returning * into b;
 elsif b.state not in ('checkout_pending','checkout_created') or b.plan<>p_plan or b.period<>p_period then
  raise exception 'checkout or subscription already exists' using errcode='40001';
 end if;
 return jsonb_build_object('request',b.request_id,'customer',b.customer_id,'session',b.session_id);
end;$$;
create or replace function public.sitovela_billing_customer(w uuid) returns text
language plpgsql security definer set search_path='' as $$
begin perform sitovela_private.business_gate(w,'billing',false);
 return (select customer_id from sitovela_private.billing_test where workspace_id=w);
end;$$;
create or replace function public.sitovela_billing_link(w uuid,r uuid,s text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if s !~ '^cs_test_[a-zA-Z0-9_]+$' then raise exception 'invalid session' using errcode='22023';end if;
 perform 1 from public.sitovela_workspaces where id=w for update;
 update sitovela_private.billing_test set session_id=s,state=case when state='checkout_pending' then 'checkout_created' else state end,updated_at=now()
 where workspace_id=w and request_id=r and (session_id is null or session_id=s);
 return found;
end;$$;
create or replace function public.sitovela_billing_apply(w uuid,r uuid,e text,et text,ts bigint,c text,s text,st text,p_plan text,p_period text) returns boolean
language plpgsql security definer set search_path='' as $$
declare b sitovela_private.billing_test%rowtype;
begin
 if e !~ '^evt_[a-zA-Z0-9_]+$' or ts<=0 or et not in ('checkout.session.completed','checkout.session.expired','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted') or st not in ('active','trialing','past_due','unpaid','cancelled','incomplete','paused') or (c is not null and c !~ '^cus_[a-zA-Z0-9_]+$') or (s is not null and s !~ '^sub_[a-zA-Z0-9_]+$') then raise exception 'invalid' using errcode='22023';end if;
 perform 1 from public.sitovela_workspaces where id=w for update;
 select * into b from sitovela_private.billing_test where workspace_id=w and request_id=r;
 if not found then return false;end if;
 if b.plan<>p_plan or b.period<>p_period or (b.customer_id is not null and c is not null and b.customer_id<>c) or (b.subscription_id is not null and s is not null and b.subscription_id<>s) then raise exception 'billing mismatch' using errcode='23514';end if;
 if exists(select 1 from sitovela_private.billing_events where event_id=e) then return true;end if;
 insert into sitovela_private.billing_events(event_id,workspace_id,event_type,event_at) values(e,w,et,ts);
 if ts>=b.last_event_at then
  if et='checkout.session.expired' and b.state not in ('checkout_pending','checkout_created') then return true;end if;
  update sitovela_private.billing_test set state=st,customer_id=coalesce(c,customer_id),subscription_id=coalesce(s,subscription_id),last_event_at=ts,last_event_id=e,updated_at=now() where workspace_id=w;
 end if;
 return true;
end;$$;
revoke all on function sitovela_private.business_gate(uuid,text,boolean),sitovela_private.operations_plan_guard() from public,anon,authenticated,service_role;
revoke all on function public.sitovela_create_starter(uuid,uuid,text,text,jsonb),public.sitovela_operations_read(uuid,text),public.sitovela_operations_write(uuid,text,text,jsonb),public.sitovela_resolve_domain(text),public.sitovela_billing_prepare(uuid,text,text),public.sitovela_billing_customer(uuid),public.sitovela_billing_link(uuid,uuid,text),public.sitovela_billing_apply(uuid,uuid,text,text,bigint,text,text,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_create_starter(uuid,uuid,text,text,jsonb),public.sitovela_operations_read(uuid,text),public.sitovela_operations_write(uuid,text,text,jsonb),public.sitovela_billing_prepare(uuid,text,text),public.sitovela_billing_customer(uuid) to authenticated;
grant execute on function public.sitovela_resolve_domain(text) to anon,authenticated;
grant execute on function public.sitovela_billing_link(uuid,uuid,text),public.sitovela_billing_apply(uuid,uuid,text,text,bigint,text,text,text,text,text) to service_role;

create table if not exists sitovela_private.operations_audit(
 id uuid primary key default gen_random_uuid(),actor uuid not null, action text not null, target uuid, old_state text,new_state text,reason text,created_at timestamptz not null default now());
alter table sitovela_private.operations_audit enable row level security;
revoke all on sitovela_private.operations_audit from public,anon,authenticated,service_role;
create or replace function public.sitovela_ops_admin_read() returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid:=sitovela_private.require_admin();
begin
 insert into sitovela_private.operations_audit(actor,action) values(a,'read');
 return jsonb_build_object('managed',coalesce((select jsonb_agg(to_jsonb(x)) from (select m.*,w.name as workspace_name from sitovela_private.managed_projects m join public.sitovela_workspaces w on w.id=m.workspace_id order by m.created_at desc limit 100)x),'[]'),
 'domains',coalesce((select jsonb_agg(to_jsonb(x)) from (select d.*,w.name as workspace_name from sitovela_private.customer_domains d join public.sitovela_workspaces w on w.id=d.workspace_id order by d.created_at desc limit 100)x),'[]'),
 'events',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from sitovela_private.operations_audit order by created_at desc limit 100)x),'[]'));
end;$$;
create or replace function public.sitovela_ops_admin_change(m text,target uuid,expected text,next_state text,why text) returns uuid
language plpgsql security definer set search_path='' as $$
declare a uuid:=sitovela_private.require_admin(); old_state text; w uuid;
begin
 if char_length(why) not between 5 and 160 or why ~ '[[:cntrl:]]' then raise exception 'reason required' using errcode='22023';end if;
 if m='managed' then
  select workspace_id into w from sitovela_private.managed_projects where id=target;
  perform 1 from public.sitovela_workspaces where id=w for update;
  select state into old_state from sitovela_private.managed_projects where id=target for update;
  if old_state is distinct from expected or not coalesce((old_state='requested' and next_state in ('accepted','cancelled')) or (old_state='accepted' and next_state in ('in_progress','cancelled')) or (old_state='in_progress' and next_state in ('review','cancelled')) or (old_state='review' and next_state in ('in_progress','complete','cancelled')),false) then raise exception 'state conflict' using errcode='40001';end if;
  update sitovela_private.managed_projects set state=next_state where id=target;
 elsif m='domains' then
  select workspace_id into w from sitovela_private.customer_domains where id=target;
  perform 1 from public.sitovela_workspaces where id=w for update;
  select state into old_state from sitovela_private.customer_domains where id=target for update;
  -- Activation only through the dedicated database operator procedure, after DNS + Vercel + SSL verification.
  if old_state is distinct from expected or old_state not in ('pending','active') or next_state<>'disabled' then raise exception 'state conflict' using errcode='40001';end if;
  update sitovela_private.customer_domains set state='disabled' where id=target;
 else raise exception 'invalid' using errcode='22023';end if;
 insert into sitovela_private.operations_audit(actor,action,target,old_state,new_state,reason) values(a,m,target,old_state,next_state,why);
 return target;
end;$$;
revoke all on function public.sitovela_ops_admin_read(),public.sitovela_ops_admin_change(text,uuid,text,text,text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_ops_admin_read(),public.sitovela_ops_admin_change(text,uuid,text,text,text) to authenticated;

create or replace function public.sitovela_public_tools(s uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('booking',t.bookings and w.plan_id in ('professional','business'),'catalog',t.catalog and w.plan_id='business',
 'slots',case when t.bookings and w.plan_id in ('professional','business') then coalesce((select jsonb_agg(to_jsonb(x)) from (select a.id,a.start_at,a.end_at,a.service,f.name as staff from sitovela_private.availability_slots a join sitovela_private.staff_profiles f on f.id=a.staff_id where a.workspace_id=w.id and a.enabled and f.active and a.start_at>now() and not exists(select 1 from sitovela_private.appointments b where b.slot_id=a.id and b.state in ('confirmed','completed')) order by a.start_at limit 100)x),'[]') else '[]'::jsonb end,
 'products',case when t.catalog and w.plan_id='business' then coalesce((select jsonb_agg(to_jsonb(x)) from (select name,description,price_cents,(stock>0) as available from sitovela_private.product_catalog where workspace_id=w.id and active order by name limit 100)x),'[]') else '[]'::jsonb end)
 from sitovela_private.public_tools t join public.sitovela_workspaces w on w.id=t.workspace_id join sitovela_private.site_publications p on p.website_id=t.website_id where t.website_id=s and p.version_id is not null
$$;
-- Service-only insertion; explicitly enabled test site, requests never reserve slots or send email.
create or replace function public.sitovela_public_booking_request(s uuid,slot uuid,r uuid,n text,e text) returns uuid language plpgsql security definer set search_path='' as $$
declare w uuid;out_id uuid;
begin
 select workspace_id into w from sitovela_private.public_tools where website_id=s and bookings;
 if w is null then raise exception 'not available' using errcode='42501';end if;
 perform 1 from public.sitovela_workspaces where id=w for update;
 if not exists(select 1 from sitovela_private.public_tools t join public.sitovela_workspaces a on a.id=t.workspace_id join sitovela_private.site_publications p on p.website_id=t.website_id where t.website_id=s and t.bookings and a.plan_id in ('professional','business') and p.version_id is not null) then raise exception 'not available' using errcode='42501';end if;
 select id into out_id from sitovela_private.booking_requests where workspace_id=w and website_id=s and request_id=r and slot_id=slot and guest_name=n and guest_email=e;
 if out_id is not null then return out_id;end if;
 if length(n) not between 1 and 120 or length(e) not between 3 and 254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or n ~ '[[:cntrl:]]' or not exists(select 1 from sitovela_private.availability_slots a join sitovela_private.staff_profiles f on f.id=a.staff_id where a.workspace_id=w and a.id=slot and a.enabled and f.active and a.start_at>now() and not exists(select 1 from sitovela_private.appointments b where b.slot_id=a.id and b.state in ('confirmed','completed'))) then raise exception 'invalid request' using errcode='23514';end if;
 if (select count(*) from sitovela_private.booking_requests where workspace_id=w)>=500 or (select count(*) from sitovela_private.booking_requests where workspace_id=w and created_at>now()-interval '1 hour')>=20 then raise exception 'request limit' using errcode='23514';end if;
 insert into sitovela_private.booking_requests(workspace_id,website_id,slot_id,request_id,guest_name,guest_email) values(w,s,slot,r,n,e) returning id into out_id;
 return out_id;
end;$$;
revoke all on function public.sitovela_public_tools(uuid),public.sitovela_public_booking_request(uuid,uuid,uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_public_tools(uuid) to anon,authenticated;
grant execute on function public.sitovela_public_booking_request(uuid,uuid,uuid,text,text) to service_role;
commit;
