begin;
-- Keep internal site IDs and existing customer aliases unchanged.
create table if not exists sitovela_private.site_alias_history(
 alias text primary key check(alias ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(alias) between 3 and 48),
 website_id uuid not null references public.sitovela_websites(id) on delete restrict,
 created_at timestamptz not null default now()
);
alter table sitovela_private.site_alias_history enable row level security;
revoke all on sitovela_private.site_alias_history from public,anon,authenticated,service_role;

create or replace function sitovela_private.valid_site_alias(a text) returns boolean language sql immutable set search_path='' as $$
 select coalesce(length(a) between 3 and 48 and a ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and a !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and a not in ('admin','account','workspace','support','login','register','api','www','sitovela','sitoconte'),false)
$$;

create or replace function sitovela_private.assign_site_alias(s uuid,n text) returns void language plpgsql security definer set search_path='' as $$
declare base text; candidate text; i integer:=1; suffix text;
begin
 perform pg_catalog.pg_advisory_xact_lock(178282,102);
 if exists(select 1 from sitovela_private.site_aliases where website_id=s) then return;end if;
 base:=trim(both '-' from left(regexp_replace(translate(lower(n),'àáâäãåèéêëìíîïòóôöõùúûüçñ','aaaaaaeeeeiiiiooooouuuucn'),'[^a-z0-9]+','-','g'),48));
 if not sitovela_private.valid_site_alias(base) then base:='site-'||left(replace(s::text,'-',''),12);end if;
 candidate:=base;
 while not sitovela_private.valid_site_alias(candidate) or exists(select 1 from sitovela_private.site_aliases where alias=candidate) or exists(select 1 from sitovela_private.site_alias_history where alias=candidate) loop
  i:=i+1;suffix:='-'||i::text;candidate:=trim(trailing '-' from left(base,48-length(suffix)))||suffix;
 end loop;
 insert into sitovela_private.site_aliases(alias,website_id) values(candidate,s);
end;$$;
create or replace function sitovela_private.auto_site_alias() returns trigger language plpgsql security definer set search_path='' as $$
begin perform sitovela_private.assign_site_alias(new.id,new.name);return new;end;$$;
drop trigger if exists sitovela_auto_site_alias on public.sitovela_websites;
create trigger sitovela_auto_site_alias after insert on public.sitovela_websites for each row execute function sitovela_private.auto_site_alias();

-- Backfill only missing addresses, in deterministic order.
do $$ declare r record; begin
 for r in select id,name from public.sitovela_websites order by id loop
  perform sitovela_private.assign_site_alias(r.id,r.name);
 end loop;
end;$$;

create or replace function public.sitovela_site_alias_set(s uuid,a text) returns boolean language plpgsql security definer set search_path='' as $$
declare w uuid;old text;begin
 select workspace_id into w from public.sitovela_websites where id=s;
 if w is null then raise exception 'denied' using errcode='42501';end if;
 perform sitovela_private.business_gate(w,'billing',true);
 if not sitovela_private.valid_site_alias(a) then raise exception 'invalid alias' using errcode='22023';end if;
 perform pg_catalog.pg_advisory_xact_lock(178282,102);
 select alias into old from sitovela_private.site_aliases where website_id=s;
 if old=a then return true;end if;
 if exists(select 1 from sitovela_private.site_aliases where alias=a and website_id<>s) or exists(select 1 from sitovela_private.site_alias_history where alias=a and website_id<>s) then raise exception 'address unavailable' using errcode='23505';end if;
 delete from sitovela_private.site_alias_history where alias=a and website_id=s;
 if old is not null then
  insert into sitovela_private.site_alias_history(alias,website_id) values(old,s);
  update sitovela_private.site_aliases set alias=a where website_id=s;
 else insert into sitovela_private.site_aliases(alias,website_id) values(a,s);end if;
 return true;
end;$$;
create or replace function public.sitovela_site_alias_read(s uuid) returns text language plpgsql security definer set search_path='' as $$
begin perform sitovela_private.site_access(s,'read');return (select alias from sitovela_private.site_aliases where website_id=s);end;$$;
create or replace function public.sitovela_site_alias_list(w uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform sitovela_private.business_gate(w,'domains',false);return coalesce((select jsonb_agg(jsonb_build_object('alias',a.alias,'site',a.website_id)) from sitovela_private.site_aliases a join public.sitovela_websites s on s.id=a.website_id where s.workspace_id=w),'[]');end;$$;

create or replace function public.sitovela_site_public_address(a text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('site',s.id,'locale',s.default_locale,'alias',x.alias)
 from public.sitovela_websites s
 join sitovela_private.site_publications p on p.website_id=s.id and p.version_id is not null
 left join sitovela_private.site_aliases x on x.website_id=s.id
 where s.id=case when a ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then a::uuid else null end
 or x.alias=a or exists(select 1 from sitovela_private.site_alias_history h where h.alias=a and h.website_id=s.id)
 limit 1
$$;
create or replace function public.sitovela_site_alias_resolve(a text) returns jsonb language sql stable security definer set search_path='' as $$
 select public.sitovela_site_public_address(a)-'alias' where a !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
$$;
revoke all on function sitovela_private.valid_site_alias(text),sitovela_private.assign_site_alias(uuid,text),sitovela_private.auto_site_alias() from public,anon,authenticated,service_role;
revoke all on function public.sitovela_site_public_address(text) from public,anon,authenticated,service_role;
grant execute on function public.sitovela_site_public_address(text) to anon,authenticated;
commit;
