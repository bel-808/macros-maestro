-- Accounts are optional. This file creates everything the app needs in Supabase.
-- Run it once in the SQL editor. Running it again is harmless.
--
-- Each person has one row of saved entries and a short record of what they
-- agreed to. Row level security limits every request to the signed-in person's
-- own rows, so the publishable key in the website cannot read anyone's data.

create table if not exists public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('account', 'avoid')),
  granted boolean not null,
  -- Which version of the wording the person saw.
  wording text not null check (length(wording) between 1 and 60),
  at timestamptz not null default now()
);
create index if not exists consents_latest on public.consents (user_id, kind, id desc);

create table if not exists public.saves (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 300000),
  -- Foods to avoid. Null means the person has not agreed to save them.
  avoid jsonb check (jsonb_typeof(avoid) = 'array' and octet_length(avoid::text) < 20000),
  -- Goes up by one with each save, so two devices cannot overwrite each other.
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);

-- The latest answer to one consent question. False when it was never asked.
create or replace function public.has_agreed(question text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce((
    select granted from public.consents
    where user_id = (select auth.uid()) and kind = question
    order by id desc limit 1
  ), false)
$$;

create or replace function public.stamp_save() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  new.revision := case when tg_op = 'INSERT' then 1 else old.revision + 1 end;
  return new;
end
$$;
drop trigger if exists stamp_save on public.saves;
create trigger stamp_save before insert or update on public.saves
  for each row execute function public.stamp_save();

alter table public.consents enable row level security;
alter table public.saves enable row level security;

drop policy if exists "read own consents" on public.consents;
create policy "read own consents" on public.consents for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "add own consents" on public.consents;
create policy "add own consents" on public.consents for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "read own save" on public.saves;
create policy "read own save" on public.saves for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "add own save" on public.saves;
create policy "add own save" on public.saves for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.has_agreed('account')
    and (avoid is null or public.has_agreed('avoid'))
  );
drop policy if exists "change own save" on public.saves;
create policy "change own save" on public.saves for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and public.has_agreed('account')
    and (avoid is null or public.has_agreed('avoid'))
  );

-- Removes the sign-in record. The rows above go with it.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = auth.uid();
end
$$;

-- Only what the app uses, and nothing for visitors who are not signed in.
revoke all on public.consents, public.saves from anon, authenticated;
grant select on public.consents, public.saves to authenticated;
grant insert (kind, granted, wording) on public.consents to authenticated;
grant insert (data, avoid), update (data, avoid) on public.saves to authenticated;
revoke all on function public.delete_my_account(), public.has_agreed(text), public.stamp_save() from public, anon, authenticated;
grant execute on function public.delete_my_account(), public.has_agreed(text) to authenticated;
