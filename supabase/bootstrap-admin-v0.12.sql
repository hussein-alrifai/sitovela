-- Manual, one-time bootstrap: edit BOTH placeholders, using the exact confirmed Auth user UUID/email from your dedicated project.
-- Run only as the database operator AFTER V0.12 migration. No application role gets this permission.
-- Establish your authenticator factor in Account first. Do not assign a shared or unverified account.
begin;
do $$
declare founder_id uuid:='REPLACE_WITH_EXACT_AUTH_USER_UUID'::uuid;
 founder_email text:='REPLACE_WITH_EXACT_CONFIRMED_EMAIL';
begin
 if founder_email like 'REPLACE_WITH_%' or not exists(select 1 from auth.users where id=founder_id and email=founder_email and email_confirmed_at is not null) then raise exception 'Founder identity mismatch; nothing changed';end if;
 lock table sitovela_private.platform_roles in share row exclusive mode;
 if exists(select 1 from sitovela_private.platform_roles where role='super_admin' and user_id<>founder_id) then raise exception 'A different super administrator already exists; review manually';end if;
 if exists(select 1 from sitovela_private.platform_roles where user_id=founder_id and role<>'super_admin') then raise exception 'Existing platform assignment requires operator review';end if;
 insert into sitovela_private.platform_roles(user_id,role) values(founder_id,'super_admin') on conflict(user_id) do nothing;
end;$$;
commit;
