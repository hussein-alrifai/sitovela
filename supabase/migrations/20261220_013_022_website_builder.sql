-- V0.13–V0.22: customer workspace, versioned site documents, scoped media, publication and six templates.
-- Requires V0.11 and V0.12. Additive; the existing website row remains the private project record.
begin;
create table if not exists sitovela_private.site_documents (
 website_id uuid primary key,
 workspace_id uuid not null,
 document jsonb not null,
 revision integer not null check(revision between 1 and 2000000000),
 updated_by uuid not null,
 updated_at timestamptz not null default now(),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict
);
create table if not exists sitovela_private.site_media (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 website_id uuid not null,
 workspace_id uuid not null,
 name text not null check(char_length(name) between 1 and 100 and name !~ '[[:cntrl:]]'),
 bytes integer not null check(bytes between 1 and 4000000),
 width integer not null check(width between 1 and 2400),
 height integer not null check(height between 1 and 2400),
 sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 state text not null default 'pending' check(state in ('pending','ready','deleting')),
 created_by uuid not null,
 created_at timestamptz not null default now(),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,
 unique(website_id,id)
);
create index if not exists sitovela_media_workspace_idx on sitovela_private.site_media(workspace_id,website_id);
create table if not exists sitovela_private.site_versions (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 website_id uuid not null,
 workspace_id uuid not null,
 document jsonb not null,
 draft_revision integer not null check(draft_revision>0),
 source_version_id uuid,
 created_by uuid not null,
 created_at timestamptz not null default now(),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,
 unique(website_id,id),
 foreign key(website_id,source_version_id) references sitovela_private.site_versions(website_id,id) on delete restrict
);
create index if not exists sitovela_versions_site_idx on sitovela_private.site_versions(website_id,created_at desc,id);
create table if not exists sitovela_private.site_publications (
 website_id uuid primary key,
 workspace_id uuid not null,
 version_id uuid,
 updated_by uuid not null,
 updated_at timestamptz not null default now(),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,
 foreign key(website_id,version_id) references sitovela_private.site_versions(website_id,id) on delete restrict
);
-- One active published website per workspace, as in the original plan; V0.10's three private draft projects remain.
create unique index if not exists sitovela_one_live_site_idx on sitovela_private.site_publications(workspace_id) where version_id is not null;
create table if not exists sitovela_private.site_publish_events (
 website_id uuid not null,
 workspace_id uuid not null,
 request_id uuid not null,
 action text not null check(action in ('publish','rollback','unpublish')),
 version_id uuid,
 expected_version uuid,
 expected_revision integer not null check(expected_revision>=0),
 source_version uuid,
 actor_id uuid not null,
 created_at timestamptz not null default now(),
 primary key(website_id,request_id),
 foreign key(workspace_id,website_id) references public.sitovela_websites(workspace_id,id) on delete restrict,
 foreign key(website_id,version_id) references sitovela_private.site_versions(website_id,id) on delete restrict
);
alter table sitovela_private.site_documents enable row level security;
alter table sitovela_private.site_media enable row level security;
alter table sitovela_private.site_versions enable row level security;
alter table sitovela_private.site_publications enable row level security;
alter table sitovela_private.site_publish_events enable row level security;
revoke all on sitovela_private.site_documents,sitovela_private.site_media,sitovela_private.site_versions,sitovela_private.site_publications,sitovela_private.site_publish_events from public,anon,authenticated,service_role;

-- Supabase Storage bucket is private. All application downloads and uploads go through scoped server routes.
-- A restrictive policy prevents an unrelated permissive Storage policy from exposing this bucket.
-- Supabase hosted projects have these tables. The local fixture supplies minimal equivalents.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('sitovela-site-media','sitovela-site-media',false,4000000,array['image/webp'])
on conflict(id) do update set public=false,file_size_limit=4000000,allowed_mime_types=array['image/webp'];
drop policy if exists sitovela_media_server_only on storage.objects;
create policy sitovela_media_server_only on storage.objects as restrictive for all to anon,authenticated
 using(bucket_id<>'sitovela-site-media') with check(bucket_id<>'sitovela-site-media');

-- Fixed JSON structure. Text is plain data; no arbitrary HTML, script, CSS or unsafe navigation schemes.
create or replace function sitovela_private.site_keys(v jsonb,k text[]) returns boolean language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(v)='object' and v ?& k and v-k='{}'::jsonb,false)
$$;
create or replace function sitovela_private.site_text(v jsonb,max_len integer,min_len integer default 0) returns boolean language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(v)='string' and char_length(v#>>'{}') between min_len and max_len and (v#>>'{}') !~ '[[:cntrl:]]',false)
$$;
create or replace function sitovela_private.site_uuid(v jsonb) returns boolean language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(v)='string' and (v#>>'{}') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',false)
$$;
create or replace function sitovela_private.site_media_value(v jsonb) returns boolean language sql immutable set search_path='' as $$
 select coalesce(v='null'::jsonb or sitovela_private.site_uuid(v),false)
$$;
create or replace function sitovela_private.site_media_ids(doc jsonb) returns setof uuid language sql immutable set search_path='' as $$
 select distinct value::uuid from (
 select doc->'brand'->>'logo' as value
 union all select b->>'media' from jsonb_array_elements(doc->'pages') p cross join lateral jsonb_array_elements(p->'blocks') b
 union all select i->>'media' from jsonb_array_elements(doc->'pages') p cross join lateral jsonb_array_elements(p->'blocks') b cross join lateral jsonb_array_elements(b->'items') i
 ) m where value is not null
$$;
create or replace function sitovela_private.validate_site_document(doc jsonb,site uuid,p_plan text,p_default text) returns void
language plpgsql security definer set search_path='' as $$
declare p jsonb;b jsonb;i jsonb; limits record; langs text[]; slugs text[]; k text; ids text[]:='{}'; pair text; pairs text[]:='{}'; blockids text[];
begin
 select * into limits from sitovela_private.plan_limits(p_plan);
 if limits.pages is null or doc is null or octet_length(doc::text)>800000 or not sitovela_private.site_keys(doc,array['schema','template','default_locale','brand','pages']) or doc->'schema' is distinct from '1'::jsonb or not coalesce(doc->>'template' in ('studio','tavola','frame','forma','atelier','terra'),false) or doc->>'default_locale' is distinct from p_default then raise exception 'invalid document' using errcode='22023';end if;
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

-- Lock workspace on mutations, then rederive role at the database. AAL2 for privileged administrator edits and publication.
create or replace function sitovela_private.site_access(p_site uuid,p_mode text) returns table(wid uuid,plan text,default_lang text,site_name text,role text,actor uuid)
language plpgsql security definer set search_path='' as $$
declare w uuid;r text;caller uuid:=sitovela_private.verified_caller();
begin
 select s.workspace_id into w from public.sitovela_websites s where s.id=p_site;
 if w is null or caller is null then raise exception 'site unavailable' using errcode='42501';end if;
 r:=sitovela_private.workspace_role(w);
 if r is null or r not in ('owner','business_admin','content_editor') then raise exception 'site unavailable' using errcode='42501';end if;
 if p_mode in ('edit','publish') then
  perform 1 from public.sitovela_workspaces where id=w for update;
  r:=sitovela_private.workspace_role(w);
  if r is null or r not in ('owner','business_admin','content_editor') or (r='business_admin' and not sitovela_private.aal2()) or (p_mode='publish' and (r not in ('owner','business_admin') or not sitovela_private.aal2())) then raise exception 'site unavailable' using errcode='42501';end if;
 end if;
 return query select w,a.plan_id,s.default_locale,s.name,r,caller from public.sitovela_workspaces a join public.sitovela_websites s on s.workspace_id=a.id where s.id=p_site and a.id=w;
end;$$;

create or replace function public.sitovela_builder_read(p_site uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare a record; d record; pub uuid; media jsonb; history jsonb; events jsonb; used bigint;
begin
 select * into a from sitovela_private.site_access(p_site,'read');
 select document,revision,updated_at into d from sitovela_private.site_documents where website_id=p_site;
 select version_id into pub from sitovela_private.site_publications where website_id=p_site;
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'name',m.name,'bytes',m.bytes,'width',m.width,'height',m.height,'state',m.state,'created_at',m.created_at) order by m.created_at desc,m.id),'[]'::jsonb) into media from sitovela_private.site_media m where m.website_id=p_site;
 select coalesce(sum(bytes),0) into used from sitovela_private.site_media where workspace_id=a.wid;
 select coalesce(jsonb_agg(to_jsonb(v) order by v.created_at desc,v.id),'[]'::jsonb) into history from (select id,draft_revision,source_version_id,created_at from sitovela_private.site_versions where website_id=p_site order by created_at desc,id desc limit 50) v;
 select coalesce(jsonb_agg(to_jsonb(e) order by e.created_at desc),'[]'::jsonb) into events from (select action,version_id,source_version,created_at from sitovela_private.site_publish_events where website_id=p_site order by created_at desc,request_id desc limit 20) e;
 return jsonb_build_object('site_id',p_site,'workspace_id',a.wid,'name',a.site_name,'default_locale',a.default_lang,'plan',a.plan,'role',a.role,'can_edit',a.role<>'business_admin' or sitovela_private.aal2(),'can_publish',a.role in ('owner','business_admin') and sitovela_private.aal2(),'document',d.document,'revision',coalesce(d.revision,0),'updated_at',d.updated_at,'published_version',pub,'media',media,'media_bytes',used,'versions',history,'events',events);
end;$$;

create or replace function public.sitovela_builder_save(p_site uuid,p_expected integer,p_document jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare a record; old_rev integer; new_rev integer;
begin
 select * into a from sitovela_private.site_access(p_site,'edit');
 if p_expected is null or p_expected<0 then raise exception 'invalid revision' using errcode='22023';end if;
 select revision into old_rev from sitovela_private.site_documents where website_id=p_site for update;
 if coalesce(old_rev,0)<>p_expected then raise exception 'draft changed' using errcode='40001';end if;
 perform sitovela_private.validate_site_document(p_document,p_site,a.plan,a.default_lang);
 new_rev:=p_expected+1;
 insert into sitovela_private.site_documents(website_id,workspace_id,document,revision,updated_by) values(p_site,a.wid,p_document,new_rev,a.actor)
 on conflict(website_id) do update set document=excluded.document,revision=excluded.revision,updated_by=excluded.updated_by,updated_at=now();
 return new_rev;
end;$$;

-- Publication decisions are explicit, idempotent and compare current draft and live pointer.
create or replace function public.sitovela_builder_publish(p_site uuid,p_action text,p_expected_revision integer,p_expected_version uuid,p_source_version uuid,p_request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a record; d record; current_version uuid; new_version uuid; old_event sitovela_private.site_publish_events%rowtype; source record; revision integer; doc jsonb;
begin
 select * into a from sitovela_private.site_access(p_site,'publish');
 if p_action is null or p_action not in ('publish','rollback','unpublish') or p_request is null or p_expected_revision is null or p_expected_revision<0 or (p_action='rollback')<>(p_source_version is not null) then raise exception 'invalid publication' using errcode='22023';end if;
 select * into old_event from sitovela_private.site_publish_events where website_id=p_site and request_id=p_request;
 if found then
  if old_event.actor_id<>a.actor or old_event.action<>p_action or old_event.expected_revision<>p_expected_revision or old_event.expected_version is distinct from p_expected_version or old_event.source_version is distinct from p_source_version then raise exception 'request conflict' using errcode='22023';end if;
  return jsonb_build_object('version',old_event.version_id,'action',old_event.action);
 end if;
 select x.document,x.revision into d from sitovela_private.site_documents x where x.website_id=p_site;
 select version_id into current_version from sitovela_private.site_publications where website_id=p_site;
 if coalesce(d.revision,0)<>p_expected_revision or current_version is distinct from p_expected_version then raise exception 'publication changed' using errcode='40001';end if;
 if p_action='unpublish' then
  if current_version is null then raise exception 'not published' using errcode='22023';end if;
  new_version:=null;
 else
  if exists(select 1 from sitovela_private.site_publications where workspace_id=a.wid and website_id<>p_site and version_id is not null) then raise exception 'one active website per workspace' using errcode='23514';end if;
  if (select count(*) from sitovela_private.site_versions where website_id=p_site)>=50 then raise exception 'preview version history limit' using errcode='23514';end if;
  if p_action='rollback' then
   select document,draft_revision into source from sitovela_private.site_versions where website_id=p_site and id=p_source_version;
   if source.document is null then raise exception 'version unavailable' using errcode='42501';end if;doc:=source.document;revision:=source.draft_revision;
  else
   doc:=d.document;revision:=d.revision;if doc is null then raise exception 'save draft first' using errcode='22023';end if;
  end if;
  perform sitovela_private.validate_site_document(doc,p_site,a.plan,a.default_lang);
  -- Reject broken internal links on publication, while drafts can be incomplete.
  if exists(select 1 from jsonb_array_elements(doc->'pages') p cross join lateral jsonb_array_elements(p->'blocks') b where b->>'action_href' like 'page:%' and not exists(select 1 from jsonb_array_elements(doc->'pages') q where q->>'locale'=p->>'locale' and q->>'slug'=substr(b->>'action_href',6))) then raise exception 'broken page link' using errcode='22023';end if;
  insert into sitovela_private.site_versions(website_id,workspace_id,document,draft_revision,source_version_id,created_by) values(p_site,a.wid,doc,revision,p_source_version,a.actor) returning id into new_version;
 end if;
 insert into sitovela_private.site_publications(website_id,workspace_id,version_id,updated_by) values(p_site,a.wid,new_version,a.actor) on conflict(website_id) do update set version_id=excluded.version_id,updated_by=excluded.updated_by,updated_at=now();
 insert into sitovela_private.site_publish_events(website_id,workspace_id,request_id,action,version_id,expected_version,expected_revision,source_version,actor_id) values(p_site,a.wid,p_request,p_action,new_version,p_expected_version,p_expected_revision,p_source_version,a.actor);
 return jsonb_build_object('version',new_version,'action',p_action);
end;$$;

-- Public reads return only the currently activated immutable snapshot, not drafts, tenant metadata or audit records.
create or replace function public.sitovela_site_public(p_site uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select v.document from sitovela_private.site_publications p join sitovela_private.site_versions v on v.website_id=p.website_id and v.id=p.version_id where p.website_id=p_site
$$;
-- Explicit storage reservation. Quotas count ready, pending and deleting bytes across the workspace.
create or replace function public.sitovela_media_reserve(p_site uuid,p_name text,p_bytes integer,p_width integer,p_height integer,p_sha text) returns jsonb language plpgsql security definer set search_path='' as $$
declare a record; mid uuid; clean text:=btrim(p_name); lim integer;
begin
 select * into a from sitovela_private.site_access(p_site,'edit');
 if clean is null or char_length(clean) not between 1 and 100 or clean~'[[:cntrl:]]' or p_bytes is null or p_bytes not between 1 and 4000000 or p_width is null or p_width not between 1 and 2400 or p_height is null or p_height not between 1 and 2400 or p_sha is null or p_sha!~'^[0-9a-f]{64}$' then raise exception 'invalid media' using errcode='22023';end if;
 select storage_mb into lim from sitovela_private.plan_limits(a.plan);
 if (select coalesce(sum(bytes),0) from sitovela_private.site_media where workspace_id=a.wid)+p_bytes>lim::bigint*1000000 or (select count(*) from sitovela_private.site_media where workspace_id=a.wid)>=1000 then raise exception 'media limit' using errcode='23514';end if;
 insert into sitovela_private.site_media(website_id,workspace_id,name,bytes,width,height,sha256,created_by) values(p_site,a.wid,clean,p_bytes,p_width,p_height,p_sha,a.actor) returning id into mid;
 return jsonb_build_object('id',mid,'path',a.wid::text||'/'||p_site::text||'/'||mid::text||'.webp');
end;$$;
-- Backend-only finalize after service-role Storage operation. Client tokens cannot mark arbitrary files ready.
create or replace function public.sitovela_media_finalize(p_id uuid,p_sha text,p_action text) returns uuid language plpgsql security definer set search_path='' as $$
declare mid uuid;
begin
 if p_action='ready' then update sitovela_private.site_media set state='ready' where id=p_id and state='pending' and sha256=p_sha returning id into mid;
 elsif p_action='removed' then delete from sitovela_private.site_media where id=p_id and state in ('pending','deleting') and sha256=p_sha returning id into mid;
 else raise exception 'invalid finalize' using errcode='22023';end if;
 if mid is null then raise exception 'media unavailable' using errcode='42501';end if;return mid;
end;$$;
create or replace function public.sitovela_media_remove(p_site uuid,p_media uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare a record;m record;
begin
 select * into a from sitovela_private.site_access(p_site,'edit');
 select * into m from sitovela_private.site_media where website_id=p_site and id=p_media for update;
 if m.id is null then raise exception 'media unavailable' using errcode='42501';end if;
 if exists(select 1 from sitovela_private.site_documents d cross join lateral sitovela_private.site_media_ids(d.document) as x(id) where d.website_id=p_site and x.id=p_media) or exists(select 1 from sitovela_private.site_versions v cross join lateral sitovela_private.site_media_ids(v.document) as x(id) where v.website_id=p_site and x.id=p_media) then raise exception 'media is referenced' using errcode='23514';end if;
 -- Pending uploads may be in flight; only remove pending via operator reconciliation or failure cleanup.
 if m.state='pending' then raise exception 'pending media' using errcode='23514';end if;
 update sitovela_private.site_media set state='deleting' where id=p_media;
 return jsonb_build_object('id',m.id,'path',a.wid::text||'/'||p_site::text||'/'||m.id::text||'.webp','sha256',m.sha256);
end;$$;
create or replace function public.sitovela_media_resolve(p_site uuid,p_media uuid,p_public boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare m record; w uuid; r text;
begin
 if p_public is true then
  if not exists(select 1 from sitovela_private.site_publications p join sitovela_private.site_versions v on v.website_id=p.website_id and v.id=p.version_id cross join lateral sitovela_private.site_media_ids(v.document) as x(id) where p.website_id=p_site and x.id=p_media) then return null;end if;
 elsif p_public is false then
  select workspace_id into w from public.sitovela_websites where id=p_site;r:=sitovela_private.workspace_role(w);
  if r is null or r not in ('owner','business_admin','content_editor') then return null;end if;
 else return null;end if;
 select * into m from sitovela_private.site_media where website_id=p_site and id=p_media and state='ready';
 if m.id is null then return null;end if;
 return jsonb_build_object('path',m.workspace_id::text||'/'||p_site::text||'/'||m.id::text||'.webp','sha256',m.sha256,'bytes',m.bytes);
end;$$;

-- Preserve V0.11 seat guard, and prevent downgrade below existing page/language/media usage of drafts or current published snapshots.
create or replace function sitovela_private.site_plan_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare d record; lim integer;
begin
 if new.plan_id is not distinct from old.plan_id then return new;end if;
 select storage_mb into lim from sitovela_private.plan_limits(new.plan_id);
 if (select coalesce(sum(bytes),0) from sitovela_private.site_media where workspace_id=old.id)>lim::bigint*1000000 then raise exception 'storage exceeds plan' using errcode='23514';end if;
 for d in select x.website_id,x.document,s.default_locale from sitovela_private.site_documents x join public.sitovela_websites s on s.id=x.website_id where x.workspace_id=old.id
 union all select v.website_id,v.document,s.default_locale from sitovela_private.site_publications p join sitovela_private.site_versions v on v.id=p.version_id join public.sitovela_websites s on s.id=v.website_id where p.workspace_id=old.id loop
  perform sitovela_private.validate_site_document(d.document,d.website_id,new.plan_id,d.default_locale);
 end loop;return new;
end;$$;
drop trigger if exists sitovela_site_plan_guard on public.sitovela_workspaces;
create trigger sitovela_site_plan_guard before update of plan_id on public.sitovela_workspaces for each row execute function sitovela_private.site_plan_guard();

revoke all on function sitovela_private.site_keys(jsonb,text[]),sitovela_private.site_text(jsonb,integer,integer),sitovela_private.site_uuid(jsonb),sitovela_private.site_media_value(jsonb),sitovela_private.site_media_ids(jsonb),sitovela_private.validate_site_document(jsonb,uuid,text,text),sitovela_private.site_access(uuid,text),sitovela_private.site_plan_guard() from public,anon,authenticated,service_role;
revoke all on function public.sitovela_builder_read(uuid),public.sitovela_builder_save(uuid,integer,jsonb),public.sitovela_builder_publish(uuid,text,integer,uuid,uuid,uuid),public.sitovela_media_reserve(uuid,text,integer,integer,integer,text),public.sitovela_media_remove(uuid,uuid),public.sitovela_media_finalize(uuid,text,text),public.sitovela_media_resolve(uuid,uuid,boolean),public.sitovela_site_public(uuid) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_builder_read(uuid),public.sitovela_builder_save(uuid,integer,jsonb),public.sitovela_builder_publish(uuid,text,integer,uuid,uuid,uuid),public.sitovela_media_reserve(uuid,text,integer,integer,integer,text),public.sitovela_media_remove(uuid,uuid) to authenticated;
grant execute on function public.sitovela_media_finalize(uuid,text,text) to service_role;
grant execute on function public.sitovela_media_resolve(uuid,uuid,boolean),public.sitovela_site_public(uuid) to anon,authenticated;
commit;
