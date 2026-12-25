-- Proves the rules in schema.sql with two people, on a plain Postgres.
-- Run it with supabase/test.sh. It never touches a real Supabase project.
\set ON_ERROR_STOP on

-- The small part of Supabase that schema.sql relies on.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
-- Supabase projects created before October 2026 open new tables to everyone. Start from that.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;

\ir schema.sql
\ir schema.sql

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

create function pg_temp.fails(command text, expected text) returns void language plpgsql as $$
begin
  execute command;
  raise exception 'TEST FAILED, this was allowed: %', command;
exception when others then
  if sqlstate <> expected then raise exception 'TEST FAILED: % gave % %', command, sqlstate, sqlerrm; end if;
end $$;
create function pg_temp.is(actual anyelement, expected anyelement, name text) returns void language plpgsql as $$
begin
  if actual is distinct from expected then raise exception 'TEST FAILED: %, got % not %', name, actual, expected; end if;
end $$;

-- Visitors who are not signed in reach nothing.
set role anon;
select pg_temp.fails('select * from public.saves', '42501');
select pg_temp.fails('select * from public.consents', '42501');
select pg_temp.fails($$insert into public.saves (data) values ('{}')$$, '42501');
select pg_temp.fails('select public.delete_my_account()', '42501');

-- Person A: nothing is saved before they agree, and foods to avoid need their own yes.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.fails($$insert into public.saves (data) values ('{}')$$, '42501');
insert into public.consents (kind, granted, wording) values ('account', true, 'v1');
select pg_temp.fails($$insert into public.saves (data, avoid) values ('{}', '["egg"]')$$, '42501');
insert into public.saves (data) values ('{"mine": "a"}');
select pg_temp.fails($$update public.saves set avoid = '["egg"]' where revision = 1$$, '42501');
insert into public.consents (kind, granted, wording) values ('avoid', true, 'v1');
update public.saves set avoid = '["egg"]' where revision = 1;
select pg_temp.is((select revision from public.saves), 2, 'revision goes up');
insert into public.consents (kind, granted, wording) values ('avoid', false, 'v1');
select pg_temp.fails($$update public.saves set data = '{"mine": "a2"}' where revision = 2$$, '42501');
update public.saves set avoid = null where revision = 2;
select pg_temp.fails($$insert into public.saves (data) values ('{}')$$, '23505');
select pg_temp.fails($$update public.saves set data = to_jsonb(repeat('x', 10))$$, '23514');
select pg_temp.fails($$update public.saves set data = jsonb_build_object('x', repeat('x', 400000))$$, '23514');
-- Nobody can write the owner, the time or the count, or rewrite what they agreed to.
select pg_temp.fails($$update public.saves set user_id = '00000000-0000-0000-0000-00000000000b'$$, '42501');
select pg_temp.fails($$update public.saves set revision = 99$$, '42501');
select pg_temp.fails($$insert into public.consents (user_id, kind, granted, wording) values ('00000000-0000-0000-0000-00000000000b', 'account', true, 'v1')$$, '42501');
select pg_temp.fails($$update public.consents set granted = false$$, '42501');
select pg_temp.fails('delete from public.consents', '42501');
select pg_temp.fails('select * from auth.users', '42501');

-- Person B sees and changes only their own.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.is((select count(*) from public.saves), 0::bigint, 'B cannot see A''s save');
select pg_temp.is((select count(*) from public.consents), 0::bigint, 'B cannot see A''s consents');
select pg_temp.is(public.has_agreed('account'), false, 'A''s consent does not count for B');
update public.saves set data = '{"mine": "stolen"}';
insert into public.consents (kind, granted, wording) values ('account', true, 'v1');
insert into public.saves (data) values ('{"mine": "b"}');
update public.saves set data = '{"mine": "b2"}';

-- A's entries are untouched. Deleting B removes B's sign-in and rows, and nobody else's.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select pg_temp.is((select data from public.saves), '{"mine": "a"}'::jsonb, 'A''s save is untouched');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select public.delete_my_account();
select pg_temp.fails($$insert into public.consents (kind, granted, wording) values ('account', true, 'v1')$$, '23503');
set request.jwt.claim.sub = '';
select pg_temp.fails('select public.delete_my_account()', '42501');
reset role;
select pg_temp.is((select count(*) from auth.users), 1::bigint, 'only B''s sign-in is gone');
select pg_temp.is((select count(*) from public.saves), 1::bigint, 'only B''s save is gone');
select pg_temp.is((select count(*) from public.consents where user_id = '00000000-0000-0000-0000-00000000000b'), 0::bigint, 'B''s consents are gone');
\echo Account rules: all checks passed.
