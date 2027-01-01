-- Logins made from the portal. Run after setup.sql. Needs the Edge Function in cloud/logins/index.ts.
create table if not exists private.setup_code (one boolean primary key default true check (one), hash text not null, until timestamptz not null);
create table if not exists private.invited (email text primary key, until timestamptz not null);

-- Only an email that was allowed a moment ago can become a login. This also stops public sign-up.
create or replace function private.gate_login() returns trigger language plpgsql security definer set search_path = '' as $$
begin if not exists (select 1 from private.invited where email = lower(new.email) and until > now()) then raise exception 'Logins are created by the Admin only'; end if; return new; end $$;
drop trigger if exists balsons_gate on auth.users; create trigger balsons_gate before insert on auth.users for each row execute function private.gate_login();
-- For the SQL Editor: lets you add a login by hand under Authentication > Users within 15 minutes.
create or replace function private.allow_login(mail text) returns text language sql security definer set search_path = '' as $$ insert into private.invited values (lower(trim(mail)), now() + interval '15 minutes') on conflict (email) do update set until = excluded.until returning 'Allowed for 15 minutes.' $$;
-- For the SQL Editor: a one-time code for the first Admin, or to get back in after a lost password. Store only its fingerprint.
create or replace function private.set_setup_code(code text, hours integer default 24) returns text language plpgsql security definer set search_path = '' as $$
begin if length(code) < 24 then return 'Use a longer code.'; end if; insert into private.setup_code values (true, encode(sha256(convert_to(code, 'UTF8')), 'hex'), now() + make_interval(hours => hours)) on conflict (one) do update set hash = excluded.hash, until = excluded.until; return 'Ready.'; end $$;

-- Called only by the Edge Function. caller = the signed-in Admin, or null with a setup code.
create or replace function private.login_role(new_role text, code text, caller uuid) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if caller is not null and exists (select 1 from public.staff where user_id = caller and role = 'admin') and new_role in ('admin','hr') then return new_role; end if;
  if caller is null and code is not null and exists (select 1 from private.setup_code where until > now() and hash = encode(sha256(convert_to(code, 'UTF8')), 'hex')) then return 'admin'; end if;
  raise exception 'not_allowed' using errcode = '42501';
end $$;
create or replace function public.login_begin(mail text, new_role text, code text, caller uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare r text := private.login_role(new_role, code, caller); u uuid;
begin select id into u from auth.users where lower(email) = lower(trim(mail)); if u is not null and u = caller then raise exception 'not_yourself' using errcode = '42501'; end if; perform private.allow_login(mail); return u; end $$;
create or replace function public.login_finish(u uuid, new_role text, code text, caller uuid) returns text language plpgsql security definer set search_path = '' as $$
declare r text := private.login_role(new_role, code, caller); m text;
begin
  select lower(email) into m from auth.users where id = u; if m is null then raise exception 'no_user' using errcode = 'PT404'; end if;
  insert into public.staff (user_id, role) values (u, r) on conflict (user_id) do update set role = excluded.role; delete from private.invited where email = m or until < now(); if caller is null then delete from private.setup_code where one; end if;
  insert into public.audit (who, op, path) values (coalesce((select email from auth.users where id = caller), 'setup code'), 'login ' || r, m); return r;
end $$;
revoke execute on all functions in schema private from public, anon, authenticated; grant execute on function private.role_of() to authenticated;
revoke execute on function public.login_begin(text, text, text, uuid), public.login_finish(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.login_begin(text, text, text, uuid), public.login_finish(uuid, text, text, uuid) to service_role;
