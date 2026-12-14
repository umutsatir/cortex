-- Sync, second design: one row per task, label, step and setting (readable in the dashboard),
-- with per-field clocks kept sparse, and one `sync` call per round that pushes and pulls.
-- Replaces the field-per-row `changes` table of 20261210000000_sync.sql (never used by anyone).

drop function if exists public.push_changes(text, jsonb);
drop table if exists public.changes;
drop sequence if exists public.changes_seq;

-- One counter per account: every push takes the next number, and rows remember the number of
-- their last change. Pulling asks for rows above the number the device saw last.
create table public.sync_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  version bigint not null default 0
);

-- Each synced table ends with the same three columns:
--   base_hlc  the clock of the push that created the row,
--   clocks    {field: hlc} only for fields written later (a field not listed has base_hlc),
--   version   the account's counter at the row's last change.
-- A deleted row keeps its ids, deleted_at and clocks; its other values are cleared.

create table public.tasks (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 100),
  title text,
  is_completed boolean,
  scheduled_date date,
  timebox_start text,
  timebox_end text,
  eisenhower_quadrant text,
  due_date date,
  estimated_minutes integer,
  priority text,
  label text,
  notes text,
  recurrence text,
  completed_at timestamptz,
  created_at timestamptz,
  deleted_at timestamptz,
  base_hlc text not null,
  clocks jsonb not null default '{}',
  version bigint not null,
  primary key (user_id, id)
);

create table public.labels (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 100),
  name text,
  color text,
  deleted_at timestamptz,
  base_hlc text not null,
  clocks jsonb not null default '{}',
  version bigint not null,
  primary key (user_id, id)
);

create table public.subtasks (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 100),
  task_id text,
  title text,
  is_completed boolean,
  position double precision,
  deleted_at timestamptz,
  base_hlc text not null,
  clocks jsonb not null default '{}',
  version bigint not null,
  primary key (user_id, id)
);

create table public.settings (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 1 and 100), -- the setting's key
  value jsonb,
  base_hlc text not null,
  clocks jsonb not null default '{}',
  version bigint not null,
  primary key (user_id, id)
);

create index tasks_pull on public.tasks (user_id, version);
create index labels_pull on public.labels (user_id, version);
create index subtasks_pull on public.subtasks (user_id, version);
create index settings_pull on public.settings (user_id, version);

-- Read your own rows; all writes go through `sync`.
alter table public.sync_state enable row level security;
alter table public.tasks enable row level security;
alter table public.labels enable row level security;
alter table public.subtasks enable row level security;
alter table public.settings enable row level security;
create policy "Read own sync state" on public.sync_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "Read own tasks" on public.tasks for select to authenticated using ((select auth.uid()) = user_id);
create policy "Read own labels" on public.labels for select to authenticated using ((select auth.uid()) = user_id);
create policy "Read own steps" on public.subtasks for select to authenticated using ((select auth.uid()) = user_id);
create policy "Read own settings" on public.settings for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.sync_state, public.tasks, public.labels, public.subtasks, public.settings to authenticated;

/**
 * Merges one pushed row into its current state (null when new), last writer wins per field.
 * Returns the merged row as JSON, or null when nothing in the push is newer.
 */
create function public.sync_merge(cur jsonb, fields jsonb, clocks jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  base text;
  kept jsonb;
  winners jsonb;
  merged jsonb;
begin
  if cur is null then
    -- New row: the oldest clock becomes the base; only fields written later are listed.
    select min(value) into base from jsonb_each_text(clocks);
    select coalesce(jsonb_object_agg(key, value), '{}') into kept from jsonb_each_text(clocks) where value <> base;
    merged := fields || jsonb_build_object('base_hlc', base, 'clocks', kept);
  else
    select jsonb_object_agg(c.key, c.value) into winners
    from jsonb_each_text(clocks) c
    where c.value > coalesce(cur -> 'clocks' ->> c.key, cur ->> 'base_hlc');
    if winners is null then
      return null;
    end if;
    select cur || coalesce(jsonb_object_agg(k, coalesce(fields -> k, 'null'::jsonb)), '{}')
      into merged from jsonb_object_keys(winners) k;
    merged := merged || jsonb_build_object('clocks', (cur -> 'clocks') || winners);
  end if;

  -- A deleted row keeps only what a sync needs; its values go.
  if merged ? 'deleted_at' and jsonb_typeof(merged -> 'deleted_at') = 'string' then
    select jsonb_object_agg(key, case when key in ('id', 'deleted_at', 'base_hlc', 'clocks') then value else 'null'::jsonb end)
      into merged from jsonb_each(merged);
  end if;
  return merged;
end;
$$;

/**
 * One sync round for the caller. `changes` is an array of {entity, id, fields: {…}, clocks: {…}}
 * (at most 500). Returns {version, tasks, labels, subtasks, settings}: every row changed after
 * `since` by other pushes, and the number to pass as `since` next time. Pushing needs Pro;
 * pulling your own data doesn't.
 */
create function public.sync(since bigint, changes jsonb default '[]')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  ver bigint;
  change jsonb;
  cur jsonb;
  merged jsonb;
  pulled jsonb;
  skipped integer := 0;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if jsonb_typeof(changes) <> 'array' or jsonb_array_length(changes) > 500 then
    raise exception 'changes must be an array of at most 500' using errcode = '22023';
  end if;

  if jsonb_array_length(changes) > 0 then
    if not public.has_pro() then
      raise exception 'sync needs Cortex Pro' using errcode = 'P0001', hint = 'pro_required';
    end if;
    -- Takes the account's next number and holds the row lock until commit, so pushes of one
    -- account run one after another and a pull never skips a number still being written.
    insert into public.sync_state as s (user_id, version) values (uid, 1)
      on conflict (user_id) do update set version = s.version + 1
      returning version into ver;
  else
    select coalesce((select version from public.sync_state where user_id = uid), 0) into ver;
  end if;

  -- A device ahead of the server (data reset) starts over.
  if since > ver then
    since := 0;
  end if;

  -- Pull before applying this push, so the caller gets what others wrote, not its own rows.
  select jsonb_build_object(
    'tasks', coalesce((select jsonb_agg(to_jsonb(t) - 'user_id' - 'version') from public.tasks t
                       where t.user_id = uid and t.version > since), '[]'),
    'labels', coalesce((select jsonb_agg(to_jsonb(t) - 'user_id' - 'version') from public.labels t
                        where t.user_id = uid and t.version > since), '[]'),
    'subtasks', coalesce((select jsonb_agg(to_jsonb(t) - 'user_id' - 'version') from public.subtasks t
                          where t.user_id = uid and t.version > since), '[]'),
    'settings', coalesce((select jsonb_agg(to_jsonb(t) - 'user_id' - 'version') from public.settings t
                          where t.user_id = uid and t.version > since), '[]')
  ) into pulled;

  for change in select value from jsonb_array_elements(changes) loop
    -- A bad row is skipped (and counted), so it can't block the rest of the queue forever.
    begin
      if change ->> 'id' is null or jsonb_typeof(change -> 'fields') <> 'object' or jsonb_typeof(change -> 'clocks') <> 'object'
         or octet_length((change -> 'fields')::text) > 65536
         or exists (select 1 from jsonb_each_text(change -> 'clocks') c where c.value !~ '^[0-9]{15}-[0-9]{5}-[0-9a-f]{16}$')
         or not (change -> 'clocks') ?& array(select jsonb_object_keys(change -> 'fields')) then
        raise exception 'malformed change';
      end if;

      case change ->> 'entity'
        when 'task' then
          select to_jsonb(t) into cur from public.tasks t where t.user_id = uid and t.id = change ->> 'id';
          merged := public.sync_merge(cur, change -> 'fields', change -> 'clocks');
          if merged is not null then
            insert into public.tasks as t
              select * from jsonb_populate_record(null::public.tasks,
                merged || jsonb_build_object('user_id', uid, 'id', change ->> 'id', 'version', ver))
            on conflict (user_id, id) do update set
              title = excluded.title, is_completed = excluded.is_completed,
              scheduled_date = excluded.scheduled_date, timebox_start = excluded.timebox_start,
              timebox_end = excluded.timebox_end, eisenhower_quadrant = excluded.eisenhower_quadrant,
              due_date = excluded.due_date, estimated_minutes = excluded.estimated_minutes,
              priority = excluded.priority, label = excluded.label, notes = excluded.notes,
              recurrence = excluded.recurrence, completed_at = excluded.completed_at,
              created_at = excluded.created_at, deleted_at = excluded.deleted_at,
              base_hlc = excluded.base_hlc, clocks = excluded.clocks, version = excluded.version;
          end if;
        when 'label' then
          select to_jsonb(t) into cur from public.labels t where t.user_id = uid and t.id = change ->> 'id';
          merged := public.sync_merge(cur, change -> 'fields', change -> 'clocks');
          if merged is not null then
            insert into public.labels as t
              select * from jsonb_populate_record(null::public.labels,
                merged || jsonb_build_object('user_id', uid, 'id', change ->> 'id', 'version', ver))
            on conflict (user_id, id) do update set
              name = excluded.name, color = excluded.color, deleted_at = excluded.deleted_at,
              base_hlc = excluded.base_hlc, clocks = excluded.clocks, version = excluded.version;
          end if;
        when 'subtask' then
          select to_jsonb(t) into cur from public.subtasks t where t.user_id = uid and t.id = change ->> 'id';
          merged := public.sync_merge(cur, change -> 'fields', change -> 'clocks');
          if merged is not null then
            insert into public.subtasks as t
              select * from jsonb_populate_record(null::public.subtasks,
                merged || jsonb_build_object('user_id', uid, 'id', change ->> 'id', 'version', ver))
            on conflict (user_id, id) do update set
              task_id = excluded.task_id, title = excluded.title, is_completed = excluded.is_completed,
              position = excluded.position, deleted_at = excluded.deleted_at,
              base_hlc = excluded.base_hlc, clocks = excluded.clocks, version = excluded.version;
          end if;
        when 'setting' then
          select to_jsonb(t) into cur from public.settings t where t.user_id = uid and t.id = change ->> 'id';
          merged := public.sync_merge(cur, change -> 'fields', change -> 'clocks');
          if merged is not null then
            insert into public.settings as t
              select * from jsonb_populate_record(null::public.settings,
                merged || jsonb_build_object('user_id', uid, 'id', change ->> 'id', 'version', ver))
            on conflict (user_id, id) do update set
              value = excluded.value, base_hlc = excluded.base_hlc, clocks = excluded.clocks, version = excluded.version;
          end if;
        else
          raise exception 'unknown entity';
      end case;
    exception when others then
      skipped := skipped + 1;
      raise warning 'sync: skipped a change of % (%)', uid, sqlerrm;
    end;
  end loop;

  return pulled || jsonb_build_object('version', ver, 'skipped', skipped);
end;
$$;

revoke execute on function public.sync(bigint, jsonb) from public, anon;
grant execute on function public.sync(bigint, jsonb) to authenticated;
revoke execute on function public.sync_merge(jsonb, jsonb, jsonb) from public, anon, authenticated;
