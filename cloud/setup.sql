-- BALSONS recruitment portal: shared database for Supabase.
-- Run the whole file once in the SQL Editor of a NEW project. Running it again is safe and keeps your records.
-- After it: 1) create the users under Authentication > Users, 2) run  select private.first_admin('your@email');

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.docs (
  col text not null check (col in ('vacancies','candidates','applications','approvals','questions','interviews','offers','handovers','plan','learn','texts','log')),
  id text not null check (id ~ '^[A-Za-z0-9_.~:@+-]{1,200}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 1000000),
  seq bigint not null,
  gone boolean not null default false,
  at timestamptz not null default now(),
  primary key (col, id)
);
create index if not exists docs_seq on public.docs (col, seq);
create unique index if not exists docs_handover_no on public.docs ((data->>'no')) where col = 'handovers' and not gone;
create sequence if not exists private.docs_seq;
create table if not exists public.staff (user_id uuid primary key references auth.users (id) on delete cascade, role text not null check (role in ('admin','hr')), at timestamptz not null default now());
create table if not exists public.audit (n bigint generated always as identity primary key, at timestamptz not null default now(), who text not null, op text not null, path text not null);
create table if not exists private.counters (kind text primary key, n integer not null);

-- Who is asking? null for everyone who was not added as staff.
create or replace function private.role_of() returns text language sql stable security definer set search_path = '' as $$ select role from public.staff where user_id = (select auth.uid()) $$;
create or replace function private.need(admin_only boolean default false) returns text language plpgsql stable security definer set search_path = '' as $$
declare r text := private.role_of(); begin if r is null or (admin_only and r <> 'admin') then raise exception 'not_allowed' using errcode = '42501'; end if; return r; end $$;
create or replace function private.write_audit(op text, path text) returns void language sql security definer set search_path = '' as $$ insert into public.audit (who, op, path) values (coalesce((select email from auth.users where id = auth.uid()), 'setup'), op, path) $$;

-- Nobody writes to the tables directly. Staff may read; every change goes through the functions below.
alter table public.docs enable row level security; alter table public.staff enable row level security; alter table public.audit enable row level security;
revoke all on public.docs, public.staff, public.audit from public, anon, authenticated;
grant select on public.docs, public.staff, public.audit to authenticated;
drop policy if exists docs_read on public.docs;   create policy docs_read  on public.docs  for select to authenticated using ((select private.role_of()) is not null);
drop policy if exists staff_read on public.staff; create policy staff_read on public.staff for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists audit_read on public.audit; create policy audit_read on public.audit for select to authenticated using ((select private.role_of()) = 'admin');
grant usage on schema private to authenticated; grant execute on function private.role_of() to authenticated;

create or replace function public.my_role() returns text language sql stable security definer set search_path = '' as $$ select private.role_of() $$;

-- base = the version the person last saw. If someone else changed the record since, nothing is overwritten.
create or replace function public.put_doc(c text, i text, d jsonb, base bigint default null) returns bigint language plpgsql security definer set search_path = '' as $$
declare r text := private.need(c = 'approvals'); cur public.docs%rowtype; s bigint;
begin
  perform pg_advisory_xact_lock(20270101);  -- one change at a time, so version numbers appear in order
  select * into cur from public.docs where col = c and id = i;
  if found and not cur.gone then
    if c in ('log', 'handovers') then raise exception 'not_allowed' using errcode = '42501'; end if;
    if base is not null and cur.seq > base then raise exception 'conflict' using errcode = 'PT409'; end if;
  end if;
  if c = 'log' then d := d || jsonb_build_object('by', case r when 'admin' then 'Admin' else 'HR' end); end if;
  s := nextval('private.docs_seq');
  insert into public.docs (col, id, data, seq) values (c, i, d, s) on conflict (col, id) do update set data = excluded.data, seq = excluded.seq, gone = false, at = now();
  if c <> 'log' then perform private.write_audit('save', c || '/' || i); end if;
  return s;
end $$;

-- The content is erased. Only the empty mark stays, so that other computers remove the record too.
create or replace function public.del_doc(c text, i text) returns bigint language plpgsql security definer set search_path = '' as $$
declare r text := private.need(c = 'approvals'); s bigint;
begin
  if c in ('log', 'handovers') then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(20270101); s := nextval('private.docs_seq');
  update public.docs set data = '{}', gone = true, seq = s, at = now() where col = c and id = i and not gone;
  if found then perform private.write_audit('delete', c || '/' || i); end if; return s;
end $$;

-- Two people adding resumes at the same moment never get the same number.
create or replace function public.next_no(k text) returns integer language plpgsql security definer set search_path = '' as $$
declare r text := private.need(); m integer; c text := case k when 'REC' then 'candidates' when 'HO' then 'handovers' end;
begin
  if c is null then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(20270102);
  select coalesce(max(substring(data->>'no' from '(\d{1,8})$')::integer), 0) into m from public.docs where col = c and not gone;
  insert into private.counters as t (kind, n) values (k, m + 1) on conflict (kind) do update set n = greatest(t.n, m) + 1 returning n into m; return m;
end $$;

-- Admin only. The trade list and its approvals stay, as do logins and the audit table. Returns the stored files to remove.
create or replace function public.reset_all(word text) returns setof text language plpgsql security definer set search_path = '' as $$
declare r text := private.need(true);
begin
  if word is distinct from 'RESET' then raise exception 'not_allowed' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(20270101);
  return query select data->'file'->>'asset' from public.docs where col = 'candidates' and not gone and data->'file'->>'asset' is not null;
  update public.docs set data = '{}', gone = true, seq = nextval('private.docs_seq'), at = now() where not gone and not (col = 'vacancies' or (col = 'approvals' and id like 'vac\_%'));
  delete from private.counters where kind is not null; perform private.write_audit('reset', 'all records');
end $$;

-- Admin gives or removes access. The person must first exist under Authentication > Users.
create or replace function public.staff_list() returns table (email text, role text, me boolean) language plpgsql stable security definer set search_path = '' as $$
begin perform private.need(true); return query select u.email::text, s.role, s.user_id = auth.uid() from public.staff s join auth.users u on u.id = s.user_id order by s.role, u.email; end $$;
create or replace function public.staff_set(mail text, new_role text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  perform private.need(true); select id into u from auth.users where lower(email) = lower(trim(mail));
  if u is null then raise exception 'no_user' using errcode = 'PT404'; end if;
  if u = auth.uid() then raise exception 'not_yourself' using errcode = '42501'; end if;
  if new_role is null then delete from public.staff where user_id = u; else insert into public.staff (user_id, role) values (u, new_role) on conflict (user_id) do update set role = excluded.role; end if;
  perform private.write_audit('access ' || coalesce(new_role, 'removed'), lower(trim(mail)));
end $$;
-- Run by you in the SQL Editor only, never from the portal.
create or replace function private.first_admin(mail text) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid; begin select id into u from auth.users where lower(email) = lower(trim(mail)); if u is null then return 'No such user. Create the user under Authentication > Users first.'; end if;
insert into public.staff (user_id, role) values (u, 'admin') on conflict (user_id) do update set role = 'admin'; return mail || ' is Admin now.'; end $$;

revoke execute on all functions in schema private from public, anon, authenticated; grant execute on function private.role_of() to authenticated;
revoke execute on function public.my_role(), public.put_doc(text, text, jsonb, bigint), public.del_doc(text, text), public.next_no(text), public.reset_all(text), public.staff_list(), public.staff_set(text, text) from public, anon;
grant execute on function public.my_role(), public.put_doc(text, text, jsonb, bigint), public.del_doc(text, text), public.next_no(text), public.reset_all(text), public.staff_list(), public.staff_set(text, text) to authenticated;

-- Original resumes: a private bucket that only staff can open.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('resumes', 'resumes', false, 20971520, array['application/pdf','image/jpeg','image/png','image/webp','text/plain'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists resumes_read on storage.objects;   create policy resumes_read   on storage.objects for select to authenticated using (bucket_id = 'resumes' and (select private.role_of()) is not null);
drop policy if exists resumes_add on storage.objects;    create policy resumes_add    on storage.objects for insert to authenticated with check (bucket_id = 'resumes' and (select private.role_of()) is not null);
drop policy if exists resumes_remove on storage.objects; create policy resumes_remove on storage.objects for delete to authenticated using (bucket_id = 'resumes' and (select private.role_of()) is not null);
