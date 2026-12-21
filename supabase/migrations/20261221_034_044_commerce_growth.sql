-- V0.34–V0.44 additive development release. Requires V0.33.
begin;
create table if not exists sitovela_private.growth_settings(
 workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,website_id uuid primary key,
 checkout boolean not null default false,menu boolean not null default false,blog boolean not null default false,analytics boolean not null default false,
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.merchant_test(
 workspace_id uuid primary key references public.sitovela_workspaces(id) on delete restrict,request_id uuid not null unique default gen_random_uuid(),
 account_id text unique check(account_id ~ '^acct_[A-Za-z0-9_]+$'),details_submitted boolean not null default false,
 charges_enabled boolean not null default false,payouts_enabled boolean not null default false,checked_at timestamptz,created_at timestamptz not null default now());
create table if not exists sitovela_private.promotions(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null,website_id uuid not null,
 code text not null check(code ~ '^[A-Z0-9_-]{2,24}$'),percent integer not null check(percent between 1 and 90),active boolean not null default true,
 max_uses integer not null check(max_uses between 1 and 500),ends_at timestamptz not null,created_at timestamptz not null default now(),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,unique(website_id,code),unique(workspace_id,id));
create table if not exists sitovela_private.store_orders(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null,website_id uuid not null,request_id uuid not null unique,
 request_payload jsonb not null,alias text not null check(alias ~ '^[A-Za-z0-9 _-]{1,60}$'),fulfillment text not null check(fulfillment in ('pickup','shipping')),
 subtotal_cents bigint not null check(subtotal_cents between 0 and 1000000000),discount_cents bigint not null check(discount_cents between 0 and subtotal_cents),
 total_cents bigint generated always as (subtotal_cents-discount_cents) stored,promotion_id uuid,promotion_code text,
 state text not null default 'pending' check(state in ('pending','confirmed','rejected','cancelled','shipped','completed','refunded')),
 tracking_reference text not null default '' check(length(tracking_reference)<=120),refund_cents bigint not null default 0 check(refund_cents>=0 and refund_cents<=subtotal_cents-discount_cents),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,
 foreign key(workspace_id,promotion_id) references sitovela_private.promotions(workspace_id,id) on delete restrict,unique(workspace_id,id));
create table if not exists sitovela_private.store_order_items(
 workspace_id uuid not null,order_id uuid not null,product_id uuid not null,name text not null check(length(name) between 1 and 120),
 quantity integer not null check(quantity between 1 and 20),unit_cents integer not null check(unit_cents between 0 and 100000000),
 primary key(order_id,product_id),foreign key(workspace_id,order_id) references sitovela_private.store_orders(workspace_id,id) on delete restrict,
 foreign key(workspace_id,product_id) references sitovela_private.product_catalog(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.menu_items(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null,website_id uuid not null,locale text not null check(locale in ('it','en')),
 category text not null check(length(category) between 1 and 80),name text not null check(length(name) between 1 and 120),
 description text not null check(length(description)<=500),allergens text not null check(length(allergens)<=200),
 price_cents integer not null check(price_cents between 0 and 100000000),active boolean not null default true,position integer not null check(position between 0 and 1000),
 created_at timestamptz not null default now(),foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.blog_posts(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null,website_id uuid not null,locale text not null check(locale in ('it','en')),
 slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=60),
 title text not null check(length(title) between 1 and 120),excerpt text not null check(length(excerpt)<=240),
 body text not null check(length(body) between 1 and 10000),state text not null default 'draft' check(state in ('draft','published','archived')),
 published_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(website_id,locale,slug),foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.seo_profiles(
 workspace_id uuid not null,website_id uuid not null,locale text not null check(locale in ('it','en')),slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=60),
 title text not null check(length(title) between 1 and 70),description text not null check(length(description)<=160),
 primary key(website_id,locale,slug),foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.site_daily_metrics(
 workspace_id uuid not null,website_id uuid not null,day date not null,views integer not null default 1 check(views between 1 and 10000),
 primary key(website_id,day),foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict);
create table if not exists sitovela_private.workspace_notifications(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 kind text not null check(kind in ('order_received','order_changed','support_reply','support_changed')),target uuid not null,
 created_at timestamptz not null default now(),read_at timestamptz);
create table if not exists sitovela_private.support_tickets(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.sitovela_workspaces(id) on delete restrict,
 subject text not null check(length(subject) between 3 and 120),category text not null check(category in ('technical','account','billing','general')),
 state text not null default 'open' check(state in ('open','waiting_customer','resolved','closed')),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(workspace_id,id));
create table if not exists sitovela_private.support_messages(
 id uuid primary key default gen_random_uuid(),workspace_id uuid not null,ticket_id uuid not null,sender text not null check(sender in ('customer','founder')),
 actor uuid not null,body text not null check(length(body) between 1 and 2000),created_at timestamptz not null default now(),
 foreign key(workspace_id,ticket_id) references sitovela_private.support_tickets(workspace_id,id) on delete restrict);
create index if not exists sv44_orders_workspace_idx on sitovela_private.store_orders(workspace_id,created_at desc);
create index if not exists sv44_notifications_workspace_idx on sitovela_private.workspace_notifications(workspace_id,created_at desc);
create index if not exists sv44_support_messages_idx on sitovela_private.support_messages(ticket_id,created_at);
do $$declare t text;begin foreach t in array array['growth_settings','merchant_test','promotions','store_orders','store_order_items','menu_items','blog_posts','seo_profiles','site_daily_metrics','workspace_notifications','support_tickets','support_messages'] loop
 execute format('alter table sitovela_private.%I enable row level security',t);
 execute format('revoke all on table sitovela_private.%I from public,anon,authenticated,service_role',t);
end loop;end$$;

create or replace function sitovela_private.growth_gate(w uuid,m text,writing boolean) returns text language plpgsql security definer set search_path='' as $$
begin
 if m='merchant' then return sitovela_private.business_gate(w,'billing',writing);end if;
 if m in ('orders','promotions') then return sitovela_private.business_gate(w,'products',writing);end if;
 if m='blog' then return sitovela_private.business_gate(w,'bookings',writing);end if;
 if m not in ('menu','blog','seo','analytics','notifications','support','monitoring') then raise exception 'unknown module' using errcode='22023';end if;
 return sitovela_private.business_gate(w,'managed',writing);
end;$$;
create or replace function sitovela_private.growth_notify(w uuid,k text,t uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 -- Keep the most recent 1000 shared inbox entries. Order/ticket records are independent.
 insert into sitovela_private.workspace_notifications(workspace_id,kind,target) values(w,k,t);
 delete from sitovela_private.workspace_notifications where id in (select id from sitovela_private.workspace_notifications where workspace_id=w order by created_at desc,id desc offset 1000);
end;$$;
create or replace function sitovela_private.growth_text(v text,maxlen integer,minlen integer) returns boolean language sql immutable set search_path='' as $$
 select coalesce(length(btrim(v)) between minlen and maxlen and replace(replace(v,E'\n',''),E'\r','') !~ '[[:cntrl:]]',false)
$$;
create or replace function sitovela_private.checkout_workspace(s uuid) returns uuid language sql stable security definer set search_path='' as $$
 select g.workspace_id from sitovela_private.growth_settings g join sitovela_private.public_tools t on t.website_id=g.website_id and t.workspace_id=g.workspace_id
 join public.sitovela_workspaces w on w.id=g.workspace_id join sitovela_private.site_publications p on p.website_id=g.website_id and p.version_id is not null
 where g.website_id=s and g.checkout and t.catalog and w.plan_id='business'
$$;
-- Authoritative quote: public client supplies product IDs, quantities and optional code only.
create or replace function sitovela_private.store_quote(w uuid,s uuid,items jsonb,code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare item jsonb;product record;product_key uuid;q integer;subtotal bigint:=0;discount bigint:=0;lines jsonb:='[]';promo record;pid uuid;pc text;
begin
 if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 20 then raise exception 'cart invalid' using errcode='22023';end if;
 for item in select value from jsonb_array_elements(items) loop
  if jsonb_typeof(item) is distinct from 'object' or not(item ?& array['product','quantity']) or (select count(*) from jsonb_object_keys(item))<>2 or jsonb_typeof(item->'quantity') is distinct from 'number' or (item->>'quantity') !~ '^[0-9]+$' then raise exception 'cart invalid' using errcode='22023';end if;
  product_key:=(item->>'product')::uuid;q:=(item->>'quantity')::integer;
  if q not between 1 and 20 or exists(select 1 from jsonb_array_elements(lines) x where x->>'product'=product_key::text) then raise exception 'cart invalid' using errcode='22023';end if;
  select id,name,price_cents,stock into product from sitovela_private.product_catalog where workspace_id=w and id=product_key and active;
  if not found or product.stock<q then raise exception 'unavailable product' using errcode='23514';end if;
  subtotal:=subtotal+product.price_cents::bigint*q;
  if subtotal>1000000000 then raise exception 'limit' using errcode='23514';end if;
  lines:=lines||jsonb_build_array(jsonb_build_object('product',product_key,'name',product.name,'quantity',q,'unit_cents',product.price_cents));
 end loop;
 if coalesce(code,'')<>'' then
  select * into promo from sitovela_private.promotions p where p.workspace_id=w and p.website_id=s and p.code=upper(store_quote.code) and p.active and p.ends_at>now() and
  (select count(*) from sitovela_private.store_orders o where o.promotion_id=p.id and o.state not in ('rejected','cancelled','refunded'))<p.max_uses;
  if not found then raise exception 'promotion unavailable' using errcode='23514';end if;
  pid:=promo.id;pc:=promo.code;discount:=subtotal*promo.percent/100;
 end if;
 return jsonb_build_object('lines',lines,'subtotal_cents',subtotal,'discount_cents',discount,'total_cents',subtotal-discount,'promotion_id',pid,'promotion_code',pc);
end;$$;
create or replace function public.sitovela_store_quote(s uuid,items jsonb,code text) returns jsonb language plpgsql security definer set search_path='' as $$
declare w uuid:=sitovela_private.checkout_workspace(s);
begin
 if w is null then raise exception 'disabled' using errcode='42501';end if;
 return sitovela_private.store_quote(w,s,items,code)-'promotion_id';
end;$$;
create or replace function public.sitovela_store_submit(s uuid,r uuid,items jsonb,code text,alias text,fulfillment text,expected_total bigint) returns jsonb language plpgsql security definer set search_path='' as $$
declare w uuid;quote jsonb;payload jsonb;previous record;outid uuid;line jsonb;
begin
 w:=sitovela_private.checkout_workspace(s);if w is null then raise exception 'disabled' using errcode='42501';end if;
 perform 1 from public.sitovela_workspaces where id=w for update;
 if sitovela_private.checkout_workspace(s) is distinct from w then raise exception 'disabled' using errcode='42501';end if;
 if r is null or not coalesce(alias ~ '^[A-Za-z0-9 _-]{1,60}$',false) or not coalesce(fulfillment in ('pickup','shipping'),false) or expected_total is null then raise exception 'invalid request' using errcode='22023';end if;
 payload:=jsonb_build_object('items',items,'code',upper(coalesce(code,'')),'alias',alias,'fulfillment',fulfillment,'expected_total',expected_total);
 select id,request_payload,total_cents into previous from sitovela_private.store_orders where workspace_id=w and website_id=s and request_id=r;
 if found then
  if previous.request_payload is distinct from payload then raise exception 'request changed' using errcode='40001';end if;
  return jsonb_build_object('id',previous.id,'total_cents',previous.total_cents,'test',true);
 end if;
 if (select count(*) from sitovela_private.store_orders where workspace_id=w)>=500 or (select count(*) from sitovela_private.store_orders where workspace_id=w and created_at>now()-interval '1 hour')>=20 then raise exception 'limit' using errcode='23514';end if;
 quote:=sitovela_private.store_quote(w,s,items,code);
 if (quote->>'total_cents')::bigint<>expected_total then raise exception 'quote changed' using errcode='40001';end if;
 insert into sitovela_private.store_orders(workspace_id,website_id,request_id,request_payload,alias,fulfillment,subtotal_cents,discount_cents,promotion_id,promotion_code)
 values(w,s,r,payload,alias,fulfillment,(quote->>'subtotal_cents')::bigint,(quote->>'discount_cents')::bigint,(quote->>'promotion_id')::uuid,quote->>'promotion_code') returning id into outid;
 for line in select value from jsonb_array_elements(quote->'lines') loop
  insert into sitovela_private.store_order_items(workspace_id,order_id,product_id,name,quantity,unit_cents) values(w,outid,(line->>'product')::uuid,line->>'name',(line->>'quantity')::integer,(line->>'unit_cents')::integer);
 end loop;
 perform sitovela_private.growth_notify(w,'order_received',outid);
 return jsonb_build_object('id',outid,'total_cents',(quote->>'total_cents')::bigint,'test',true);
end;$$;

create or replace function public.sitovela_growth_read(w uuid,m text) returns jsonb language plpgsql security definer set search_path='' as $$
declare p text;result jsonb;
begin
 p:=sitovela_private.growth_gate(w,m,false);
 case m
 when 'orders' then select jsonb_build_object('orders',coalesce((select jsonb_agg(to_jsonb(x)-'request_payload'-'request_id' order by x.created_at desc) from sitovela_private.store_orders x where workspace_id=w),'[]'),'items',coalesce((select jsonb_agg(to_jsonb(i)) from sitovela_private.store_order_items i where workspace_id=w),'[]'),'settings',coalesce((select jsonb_agg(to_jsonb(g)) from sitovela_private.growth_settings g where workspace_id=w),'[]')) into result;
 when 'merchant' then select coalesce((select to_jsonb(x)-'request_id'-'account_id' || jsonb_build_object('connected',x.account_id is not null) from sitovela_private.merchant_test x where workspace_id=w),'{}') into result;
 when 'promotions' then select coalesce(jsonb_agg(to_jsonb(x)||jsonb_build_object('uses',(select count(*) from sitovela_private.store_orders o where o.promotion_id=x.id and o.state not in ('rejected','cancelled','refunded'))) order by x.created_at desc),'[]') into result from sitovela_private.promotions x where workspace_id=w;
 when 'menu' then select jsonb_build_object('records',coalesce((select jsonb_agg(to_jsonb(x) order by x.position,x.name) from sitovela_private.menu_items x where workspace_id=w),'[]'),'settings',coalesce((select jsonb_agg(to_jsonb(g)) from sitovela_private.growth_settings g where workspace_id=w),'[]')) into result;
 when 'blog' then select jsonb_build_object('records',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from sitovela_private.blog_posts x where workspace_id=w),'[]'),'settings',coalesce((select jsonb_agg(to_jsonb(g)) from sitovela_private.growth_settings g where workspace_id=w),'[]')) into result;
 when 'seo' then select coalesce(jsonb_agg(to_jsonb(x) order by x.locale,x.slug),'[]') into result from sitovela_private.seo_profiles x where workspace_id=w;
 when 'analytics' then select jsonb_build_object('records',coalesce((select jsonb_agg(to_jsonb(x) order by x.day desc) from sitovela_private.site_daily_metrics x where workspace_id=w and day>=(now() at time zone 'UTC')::date-29),'[]'),'settings',coalesce((select jsonb_agg(to_jsonb(g)) from sitovela_private.growth_settings g where workspace_id=w),'[]')) into result;
 when 'notifications' then select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]') into result from (select * from sitovela_private.workspace_notifications where workspace_id=w order by created_at desc limit 100)x;
 when 'support' then select jsonb_build_object('tickets',coalesce((select jsonb_agg(to_jsonb(x) order by x.updated_at desc) from sitovela_private.support_tickets x where workspace_id=w),'[]'),'messages',coalesce((select jsonb_agg(to_jsonb(x)-'actor' order by x.created_at,x.id) from sitovela_private.support_messages x where workspace_id=w),'[]')) into result;
 when 'monitoring' then select jsonb_build_object('storage_bytes',coalesce((select sum(bytes) from sitovela_private.site_media where workspace_id=w),0),'storage_limit_mb',(select storage_mb from sitovela_private.plan_limits(p)),'media_count',(select count(*) from sitovela_private.site_media where workspace_id=w),'product_count',(select count(*) from sitovela_private.product_catalog where workspace_id=w),'product_limit',(select product_limit from sitovela_private.plan_limits(p)),'order_count',(select count(*) from sitovela_private.store_orders where workspace_id=w),'domains',coalesce((select jsonb_agg(jsonb_build_object('hostname',hostname,'state',state,'approved_at',approved_at)) from sitovela_private.customer_domains where workspace_id=w),'[]'),'sites',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'published',p.version_id is not null,'updated_at',p.updated_at)) from public.sitovela_websites s left join sitovela_private.site_publications p on p.website_id=s.id where s.workspace_id=w),'[]')) into result;
 end case;
 return jsonb_build_object('module',m,'plan',p,'data',result);
end;$$;

create or replace function public.sitovela_growth_write(w uuid,m text,op text,v jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare p text;outid uuid;target uuid;s uuid;old record;line record;actor uuid:=sitovela_private.verified_caller();n text;qty integer;after_stock integer;d integer;
begin
 p:=sitovela_private.growth_gate(w,m,true);
 if jsonb_typeof(v) is distinct from 'object' or octet_length(v::text)>24000 then raise exception 'invalid' using errcode='22023';end if;
 if op='site_setting' and m in ('orders','menu','blog','analytics') then
  s:=(v->>'site')::uuid;if jsonb_typeof(v->'enabled') is distinct from 'boolean' or not exists(select 1 from public.sitovela_websites where workspace_id=w and id=s) then raise exception 'invalid' using errcode='22023';end if;
  if m='orders' and (v->>'enabled')::boolean and not exists(select 1 from sitovela_private.public_tools where workspace_id=w and website_id=s and catalog) then raise exception 'enable catalogue first' using errcode='23514';end if;
  insert into sitovela_private.growth_settings(workspace_id,website_id) values(w,s) on conflict(website_id) do nothing;
  update sitovela_private.growth_settings set checkout=case when m='orders' then (v->>'enabled')::boolean else checkout end,menu=case when m='menu' then (v->>'enabled')::boolean else menu end,blog=case when m='blog' then (v->>'enabled')::boolean else blog end,analytics=case when m='analytics' then (v->>'enabled')::boolean else analytics end where workspace_id=w and website_id=s returning website_id into outid;
 elsif m='orders' and op='transition' then
  target:=(v->>'id')::uuid;n:=v->>'next';
  select * into old from sitovela_private.store_orders where workspace_id=w and id=target;
  if not found then raise exception 'denied' using errcode='42501';end if;
  if old.state is distinct from v->>'expected' or not coalesce((old.state='pending' and n in ('confirmed','rejected')) or (old.state='confirmed' and n in ('cancelled','shipped','completed')) or (old.state='shipped' and n in ('completed','refunded')) or (old.state='completed' and n='refunded'),false) then raise exception 'state conflict' using errcode='40001';end if;
  if n='shipped' and (old.fulfillment<>'shipping' or not sitovela_private.growth_text(v->>'tracking',120,1)) then raise exception 'tracking required' using errcode='22023';end if;
  if n='completed' and old.fulfillment='shipping' and old.state='confirmed' then raise exception 'ship first' using errcode='40001';end if;
  if n='confirmed' or (n='cancelled' and old.state='confirmed') or (n='refunded' and coalesce((v->>'restock')::boolean,false)) then
   if (select count(*) from sitovela_private.stock_events where workspace_id=w)+(select count(*) from sitovela_private.store_order_items where order_id=target)>10000 then raise exception 'stock ledger limit' using errcode='23514';end if;
   for line in select * from sitovela_private.store_order_items where workspace_id=w and order_id=target order by product_id loop
    qty:=case when n='confirmed' then -line.quantity else line.quantity end;
    update sitovela_private.product_catalog set stock=stock+qty,touched_at=now() where workspace_id=w and id=line.product_id and stock+qty between 0 and 1000000 and (n<>'confirmed' or active) returning stock into after_stock;
    if not found then raise exception 'stock unavailable' using errcode='23514';end if;
    insert into sitovela_private.stock_events(workspace_id,product_id,delta,after_stock,reason,actor) values(w,line.product_id,qty,after_stock,'Test order '||target::text||' '||n,actor);
   end loop;
  end if;
  update sitovela_private.store_orders set state=n,updated_at=now(),tracking_reference=case when n='shipped' then v->>'tracking' else tracking_reference end,refund_cents=case when n='refunded' then total_cents else refund_cents end where workspace_id=w and id=target returning id into outid;
  perform sitovela_private.growth_notify(w,'order_changed',outid);
 elsif m='promotions' and op='create' then
  if (select count(*) from sitovela_private.promotions where workspace_id=w)>=100 or (v->>'ends_at')::timestamptz not between now() and now()+interval '366 days' then raise exception 'limit' using errcode='23514';end if;
  insert into sitovela_private.promotions(workspace_id,website_id,code,percent,max_uses,ends_at) values(w,(v->>'site')::uuid,upper(v->>'code'),(v->>'percent')::integer,(v->>'max_uses')::integer,(v->>'ends_at')::timestamptz) returning id into outid;
 elsif m='promotions' and op='disable' then
  update sitovela_private.promotions set active=false where workspace_id=w and id=(v->>'id')::uuid returning id into outid;
 elsif m='menu' and op in ('create','edit') then
  if not sitovela_private.growth_text(v->>'category',80,1) or not sitovela_private.growth_text(v->>'name',120,1) or not sitovela_private.growth_text(v->>'description',500,0) or not sitovela_private.growth_text(v->>'allergens',200,0) then raise exception 'invalid' using errcode='22023';end if;
  if op='create' then
   if (select count(*) from sitovela_private.menu_items where workspace_id=w)>=300 then raise exception 'limit' using errcode='23514';end if;
   insert into sitovela_private.menu_items(workspace_id,website_id,locale,category,name,description,allergens,price_cents,position,active) values(w,(v->>'site')::uuid,v->>'locale',v->>'category',v->>'name',v->>'description',v->>'allergens',(v->>'price_cents')::integer,(v->>'position')::integer,(v->>'active')::boolean) returning id into outid;
  else update sitovela_private.menu_items set locale=v->>'locale',category=v->>'category',name=v->>'name',description=v->>'description',allergens=v->>'allergens',price_cents=(v->>'price_cents')::integer,position=(v->>'position')::integer,active=(v->>'active')::boolean where workspace_id=w and website_id=(v->>'site')::uuid and id=(v->>'id')::uuid returning id into outid;end if;
 elsif m='menu' and op='hide' then
  update sitovela_private.menu_items set active=false where workspace_id=w and id=(v->>'id')::uuid returning id into outid;
 elsif m='blog' and op in ('create','edit') then
  if not sitovela_private.growth_text(v->>'title',120,1) or not sitovela_private.growth_text(v->>'excerpt',240,0) or not sitovela_private.growth_text(v->>'body',10000,1) then raise exception 'invalid' using errcode='22023';end if;
  if op='create' then
   if (select count(*) from sitovela_private.blog_posts where workspace_id=w)>=80 then raise exception 'limit' using errcode='23514';end if;
   insert into sitovela_private.blog_posts(workspace_id,website_id,locale,slug,title,excerpt,body) values(w,(v->>'site')::uuid,v->>'locale',v->>'slug',v->>'title',v->>'excerpt',v->>'body') returning id into outid;
  else update sitovela_private.blog_posts set locale=v->>'locale',slug=v->>'slug',title=v->>'title',excerpt=v->>'excerpt',body=v->>'body',state='draft',published_at=null,updated_at=now() where workspace_id=w and website_id=(v->>'site')::uuid and id=(v->>'id')::uuid returning id into outid;end if;
 elsif m='blog' and op='state' then
  if not coalesce(v->>'next' in ('draft','published','archived'),false) then raise exception 'invalid' using errcode='22023';end if;
  update sitovela_private.blog_posts set state=v->>'next',published_at=case when v->>'next'='published' then now() else null end,updated_at=now() where workspace_id=w and id=(v->>'id')::uuid and state=v->>'expected' returning id into outid;
 elsif m='seo' and op='save' then
  s:=(v->>'site')::uuid;
  if not sitovela_private.growth_text(v->>'title',70,1) or not sitovela_private.growth_text(v->>'description',160,0) or not exists(select 1 from sitovela_private.site_documents d cross join lateral jsonb_array_elements(d.document->'pages') pg where d.workspace_id=w and d.website_id=s and pg->>'locale'=v->>'locale' and pg->>'slug'=v->>'slug') then raise exception 'page unavailable' using errcode='22023';end if;
  if (select count(*) from sitovela_private.seo_profiles where workspace_id=w)>=300 and not exists(select 1 from sitovela_private.seo_profiles where website_id=s and locale=v->>'locale' and slug=v->>'slug') then raise exception 'limit' using errcode='23514';end if;
  insert into sitovela_private.seo_profiles(workspace_id,website_id,locale,slug,title,description) values(w,s,v->>'locale',v->>'slug',v->>'title',v->>'description') on conflict(website_id,locale,slug) do update set title=excluded.title,description=excluded.description returning website_id into outid;
 elsif m='notifications' and op='read' then
  update sitovela_private.workspace_notifications set read_at=coalesce(read_at,now()) where workspace_id=w and id=(v->>'id')::uuid returning id into outid;
 elsif m='support' and op='open' then
  if not sitovela_private.growth_text(v->>'subject',120,3) or not sitovela_private.growth_text(v->>'body',2000,1) then raise exception 'invalid' using errcode='22023';end if;
  if (select count(*) from sitovela_private.support_tickets where workspace_id=w)>=100 or (select count(*) from sitovela_private.support_messages where workspace_id=w)>=500 then raise exception 'limit' using errcode='23514';end if;
  insert into sitovela_private.support_tickets(workspace_id,subject,category) values(w,v->>'subject',v->>'category') returning id into outid;
  insert into sitovela_private.support_messages(workspace_id,ticket_id,sender,actor,body) values(w,outid,'customer',actor,v->>'body');
 elsif m='support' and op='reply' then
  if not sitovela_private.growth_text(v->>'body',2000,1) or (select count(*) from sitovela_private.support_messages where workspace_id=w)>=500 then raise exception 'invalid/limit' using errcode='23514';end if;
  update sitovela_private.support_tickets set state='open',updated_at=now() where workspace_id=w and id=(v->>'id')::uuid and state in ('open','waiting_customer') returning id into outid;
  if outid is not null then insert into sitovela_private.support_messages(workspace_id,ticket_id,sender,actor,body) values(w,outid,'customer',actor,v->>'body');end if;
 elsif m='support' and op='close' then
  update sitovela_private.support_tickets set state='closed',updated_at=now() where workspace_id=w and id=(v->>'id')::uuid and state in ('resolved','open','waiting_customer') returning id into outid;
 else raise exception 'unknown operation' using errcode='22023';end if;
 if outid is null then raise exception 'denied or conflict' using errcode='42501';end if;
 return outid;
end;$$;

-- Founder-only support queue; do not expose cross-workspace content to ordinary staff.
create or replace function public.sitovela_support_admin_read() returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid:=sitovela_private.require_admin();
begin
 insert into sitovela_private.operations_audit(actor,action) values(a,'support_read');
 return jsonb_build_object('tickets',coalesce((select jsonb_agg(to_jsonb(x)) from (select t.*,w.name workspace_name from sitovela_private.support_tickets t join public.sitovela_workspaces w on w.id=t.workspace_id order by (t.state in ('open','waiting_customer')) desc,t.updated_at desc limit 100)x),'[]'),
 'messages',coalesce((select jsonb_agg(to_jsonb(x)-'actor' order by x.created_at,x.id) from (select m.* from sitovela_private.support_messages m where ticket_id in (select t.id from sitovela_private.support_tickets t order by (t.state in ('open','waiting_customer')) desc,t.updated_at desc limit 100) order by m.created_at desc limit 500)x),'[]'));
end;$$;
create or replace function public.sitovela_support_admin_change(t uuid,expected text,next_state text,body text) returns uuid language plpgsql security definer set search_path='' as $$
declare a uuid:=sitovela_private.require_admin();w uuid;old_state text;
begin
 select workspace_id into w from sitovela_private.support_tickets where id=t;if w is null then raise exception 'invalid' using errcode='42501';end if;
 perform 1 from public.sitovela_workspaces where id=w for update;
 select state into old_state from sitovela_private.support_tickets where id=t;
 if old_state is distinct from expected or not coalesce((old_state in ('open','waiting_customer') and next_state in ('waiting_customer','resolved')) or (old_state='resolved' and next_state='open'),false) then raise exception 'conflict' using errcode='40001';end if;
 if not sitovela_private.growth_text(body,2000,1) or (select count(*) from sitovela_private.support_messages where workspace_id=w)>=500 then raise exception 'invalid/limit' using errcode='23514';end if;
 insert into sitovela_private.support_messages(workspace_id,ticket_id,sender,actor,body) values(w,t,'founder',a,body);
 update sitovela_private.support_tickets set state=next_state,updated_at=now() where id=t;
 insert into sitovela_private.operations_audit(actor,action,target,old_state,new_state) values(a,'support_change',t,old_state,next_state);
 perform sitovela_private.growth_notify(w,'support_reply',t);
 return t;
end;$$;

-- Public data is restricted to opted-in, published site; SEO additionally only matches a published page.
create or replace function public.sitovela_growth_public(s uuid,k text,l text,slug text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare w uuid;g record;result jsonb;
begin
 select p.workspace_id into w from sitovela_private.site_publications p where p.website_id=s and p.version_id is not null;
 if w is null then return null;end if;
 if k='seo' then
  select jsonb_build_object('title',x.title,'description',x.description) into result from sitovela_private.seo_profiles x where x.website_id=s and x.locale=l and x.slug=sitovela_growth_public.slug and exists(select 1 from sitovela_private.site_publications pp join sitovela_private.site_versions vv on vv.website_id=pp.website_id and vv.id=pp.version_id cross join lateral jsonb_array_elements(vv.document->'pages') pg where pp.website_id=s and pg->>'locale'=l and pg->>'slug'=sitovela_growth_public.slug);return result;
 end if;
 select * into g from sitovela_private.growth_settings where website_id=s;
 if not found then return null;end if;
 if k='flags' then return jsonb_build_object('checkout',sitovela_private.checkout_workspace(s) is not null,'menu',g.menu,'blog',g.blog and exists(select 1 from public.sitovela_workspaces where id=w and plan_id in ('professional','business')),'analytics',g.analytics);end if;
 if not exists(select 1 from sitovela_private.site_publications pp join sitovela_private.site_versions vv on vv.website_id=pp.website_id and vv.id=pp.version_id cross join lateral jsonb_array_elements(vv.document->'pages') pg where pp.website_id=s and pg->>'locale'=l) then return null;end if;
 if k='store' and sitovela_private.checkout_workspace(s) is not null then
  select coalesce(jsonb_agg(to_jsonb(x) order by x.name),'[]') into result from (select id,name,description,price_cents,(stock>0) as available from sitovela_private.product_catalog where workspace_id=w and active limit 100)x;
 elsif k='menu' and g.menu then
  select coalesce(jsonb_agg(to_jsonb(x) order by x.position,x.name),'[]') into result from (select category,name,description,allergens,price_cents,position from sitovela_private.menu_items where website_id=s and locale=l and active limit 300)x;
 elsif k='blog' and g.blog and exists(select 1 from public.sitovela_workspaces where id=w and plan_id in ('professional','business')) then
  if slug='' then select coalesce(jsonb_agg(to_jsonb(x) order by x.published_at desc),'[]') into result from (select b.slug,b.title,b.excerpt,b.published_at from sitovela_private.blog_posts b where b.website_id=s and b.locale=l and b.state='published' limit 80)x;
  else select jsonb_build_object('slug',b.slug,'title',b.title,'excerpt',b.excerpt,'body',b.body,'published_at',b.published_at) into result from sitovela_private.blog_posts b where b.website_id=s and b.locale=l and b.slug=sitovela_growth_public.slug and b.state='published';end if;
 end if;
 return result;
end;$$;
create or replace function public.sitovela_growth_view(s uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare w uuid;today date:=(now() at time zone 'UTC')::date;
begin
 select g.workspace_id into w from sitovela_private.growth_settings g join sitovela_private.site_publications p on p.website_id=g.website_id and p.version_id is not null where g.website_id=s and g.analytics;
 if w is null then return false;end if;
 insert into sitovela_private.site_daily_metrics(workspace_id,website_id,day) values(w,s,today) on conflict(website_id,day) do update set views=least(site_daily_metrics.views+1,10000);
 delete from sitovela_private.site_daily_metrics where website_id=s and day<today-89;
 return true;
end;$$;
-- Stripe Connect sandbox: reserve only as verified workspace owner with MFA and Business entitlement.
create or replace function public.sitovela_merchant_prepare(w uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare a record;
begin
 if sitovela_private.growth_gate(w,'merchant',true)<>'business' then raise exception 'plan required' using errcode='42501';end if;
 insert into sitovela_private.merchant_test(workspace_id) values(w) on conflict(workspace_id) do nothing;
 select * into a from sitovela_private.merchant_test where workspace_id=w;
 return jsonb_build_object('request',a.request_id,'account',a.account_id);
end;$$;
create or replace function public.sitovela_merchant_update(w uuid,r uuid,account text,details boolean,charges boolean,payouts boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(account ~ '^acct_[A-Za-z0-9_]+$',false) or details is null or charges is null or payouts is null then raise exception 'invalid' using errcode='22023';end if;
 perform 1 from public.sitovela_workspaces where id=w for update;
 update sitovela_private.merchant_test set account_id=account,details_submitted=details,charges_enabled=charges,payouts_enabled=payouts,checked_at=now() where workspace_id=w and request_id=r and (account_id is null or account_id=account);
 return found;
end;$$;
revoke all on function sitovela_private.growth_gate(uuid,text,boolean),sitovela_private.growth_notify(uuid,text,uuid),sitovela_private.growth_text(text,integer,integer),sitovela_private.checkout_workspace(uuid),sitovela_private.store_quote(uuid,uuid,jsonb,text) from public,anon,authenticated,service_role;
revoke all on function public.sitovela_growth_read(uuid,text),public.sitovela_growth_write(uuid,text,text,jsonb),public.sitovela_support_admin_read(),public.sitovela_support_admin_change(uuid,text,text,text),public.sitovela_growth_public(uuid,text,text,text),public.sitovela_store_quote(uuid,jsonb,text),public.sitovela_store_submit(uuid,uuid,jsonb,text,text,text,bigint),public.sitovela_growth_view(uuid),public.sitovela_merchant_prepare(uuid),public.sitovela_merchant_update(uuid,uuid,text,boolean,boolean,boolean) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_growth_read(uuid,text),public.sitovela_growth_write(uuid,text,text,jsonb),public.sitovela_support_admin_read(),public.sitovela_support_admin_change(uuid,text,text,text),public.sitovela_merchant_prepare(uuid) to authenticated;
grant execute on function public.sitovela_growth_public(uuid,text,text,text) to anon,authenticated;
grant execute on function public.sitovela_store_quote(uuid,jsonb,text),public.sitovela_store_submit(uuid,uuid,jsonb,text,text,text,bigint),public.sitovela_growth_view(uuid),public.sitovela_merchant_update(uuid,uuid,text,boolean,boolean,boolean) to service_role;
-- Prevent downgrades that would strand fulfillable test orders.
create or replace function sitovela_private.growth_plan_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.plan_id='business' and new.plan_id<>'business' and exists(select 1 from sitovela_private.store_orders where workspace_id=old.id and state in ('pending','confirmed','shipped')) then
  raise exception 'resolve active test orders before downgrade' using errcode='23514';
 end if;
 return new;
end;$$;
drop trigger if exists sitovela_growth_plan_guard on public.sitovela_workspaces;
create trigger sitovela_growth_plan_guard before update of plan_id on public.sitovela_workspaces for each row execute function sitovela_private.growth_plan_guard();
revoke all on function sitovela_private.growth_plan_guard() from public,anon,authenticated,service_role;
commit;
