-- Version 002: naming a household. See 02_Specification/home-first-visit.md, part 6.
-- Run by scripts/db-apply.mjs with the database owner's account. It holds no row, no address and no secret.
-- The first script is not edited. This one adds a rule, a table and the one step the app may run.

-- R34 and R37: a household name is at most 60 characters. The first script already refuses an empty one.
alter table households
  add constraint households_name_length check (name is null or char_length(name) <= 60);

-- R40: one row for each save of a name. Who saved it, when, the name before and the name after.
-- "before" is empty the first time a household is named.
create table change_log (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  person_id uuid references people (id) on delete set null,
  changed_at timestamptz not null default now(),
  item text not null check (item in ('household')),
  field text not null check (field in ('name')),
  "before" text,
  "after" text
);
create index change_log_household_id_idx on change_log (household_id, changed_at);

-- What keeps the record of one household from another: the database returns only the rows of a household
-- the person belongs to. The app may read them. It may not add, alter or remove one (access rules).
alter table change_log enable row level security;

create policy members_read_their_changes on change_log
  for select to fledge_app
  using (exists (
    select 1 from household_members m
    where m.household_id = change_log.household_id and m.person_id = current_person()
  ));

-- R39 and R40: sets the name of a household for the signed-in person, and records the save.
-- The app cannot change a household row directly. It can only run this step, which checks who is asking.
-- Both happen or neither does: the row is locked, renamed and recorded inside the caller's transaction.
-- It returns the name the household had before, which is empty on a first naming.
-- Each table is named with its schema, and temporary tables are looked at last, so a stand-in table cannot take its place.
create function name_household(p_household uuid, p_name text) returns text
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.current_person();
  v_name text := btrim(p_name, E' \t\n\r');
  v_before text;
begin
  -- Access rules: only a member of the household may name it.
  if v_person is null or not exists (
    select 1 from public.household_members m where m.household_id = p_household and m.person_id = v_person
  ) then
    raise exception 'not a member of this household' using errcode = '42501';
  end if;
  -- R33: an empty name is never stored, and it never takes a saved name away.
  if v_name is null or v_name = '' then
    raise exception 'a household name cannot be empty' using errcode = '23514';
  end if;
  select h.name into v_before from public.households h where h.id = p_household for update;
  -- R32: the spaces around the name are removed. The table's own rule refuses a name over 60 characters.
  update public.households set name = v_name where id = p_household;
  insert into public.change_log (household_id, person_id, item, field, "before", "after")
  values (p_household, v_person, 'household', 'name', v_before, v_name);
  return v_before;
end
$$;

revoke all on function name_household(uuid, text) from public;

grant select on change_log to fledge_app;
grant execute on function name_household(uuid, text) to fledge_app;
