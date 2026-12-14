-- Sync: the latest value of every field of every row, per account, with the hybrid logical
-- clock time it was written (see the app's `lib/hlc.ts`). The newest time wins, per field.
-- Devices push through `push_changes` (Pro only) and pull by `seq`, the order rows changed in.

-- Whether the caller's plan includes sync; the same grace period as the app's `GRACE_DAYS`.
create function public.has_pro()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.entitlements e
    where e.user_id = (select auth.uid())
      and e.plan = 'pro'
      and e.paid_until is not null
      and e.paid_until + 14 >= current_date
  );
$$;

create sequence public.changes_seq;

create table public.changes (
  user_id uuid not null references auth.users (id) on delete cascade,
  entity text not null check (entity in ('task', 'subtask', 'label', 'setting')),
  row_id text not null,
  field text not null,
  value jsonb,
  hlc text not null,
  -- The device that wrote it, so a device can skip its own changes when pulling.
  device_id text not null,
  -- Taken anew on every write, so pulling "everything after seq N" finds each change.
  seq bigint not null,
  primary key (user_id, entity, row_id, field)
);

create index changes_pull on public.changes (user_id, seq);

alter table public.changes enable row level security;

-- Your own data stays readable after a plan ends (only pushing needs Pro).
create policy "Read own changes"
  on public.changes for select
  to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.changes to authenticated;

/**
 * Stores `changes` (a JSON array of {entity, row_id, field, value, hlc}) for the caller,
 * keeping a field's current value when it was written later. Returns how many were stored.
 */
create function public.push_changes(device text, changes jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  stored integer;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if not public.has_pro() then
    raise exception 'sync needs Cortex Pro' using errcode = 'P0001', hint = 'pro_required';
  end if;
  if device !~ '^[0-9a-f]{16}$' then
    raise exception 'bad device id' using errcode = '22023';
  end if;
  if jsonb_typeof(changes) <> 'array' or jsonb_array_length(changes) > 500 then
    raise exception 'changes must be an array of at most 500' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(changes) as c(entity text, row_id text, field text, value jsonb, hlc text)
    where c.entity is null or c.entity not in ('task', 'subtask', 'label', 'setting')
       or c.row_id is null or length(c.row_id) not between 1 and 100
       or c.field is null or c.field !~ '^[a-z_]{1,40}$'
       or c.hlc is null or c.hlc !~ '^[0-9]{15}-[0-9]{5}-[0-9a-f]{16}$'
       or octet_length(coalesce(c.value, 'null'::jsonb)::text) > 65536
  ) then
    raise exception 'malformed change' using errcode = '22023';
  end if;

  -- One push per account at a time: each takes its `seq` numbers and commits before the next
  -- starts, so a pull never sees a later number before an earlier one is visible.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));

  insert into public.changes as cur (user_id, entity, row_id, field, value, hlc, device_id, seq)
  select uid, c.entity, c.row_id, c.field, c.value, c.hlc, device, nextval('public.changes_seq')
  from (
    -- A field twice in one push: only its newest value (one statement can't upsert a row twice).
    select distinct on (entity, row_id, field) *
    from jsonb_to_recordset(changes) as x(entity text, row_id text, field text, value jsonb, hlc text)
    order by entity, row_id, field, hlc desc
  ) as c
  on conflict (user_id, entity, row_id, field) do update
    set value = excluded.value, hlc = excluded.hlc, device_id = excluded.device_id, seq = excluded.seq
    where cur.hlc < excluded.hlc;
  get diagnostics stored = row_count;
  return stored;
end;
$$;

revoke execute on function public.push_changes(text, jsonb) from public, anon;
grant execute on function public.push_changes(text, jsonb) to authenticated;
revoke execute on function public.has_pro() from public, anon;
grant execute on function public.has_pro() to authenticated;
