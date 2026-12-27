-- Version 003: the first saving, the first goal and the end of setup. See 02_Specification/information-entry.md, part 6.
-- Run by scripts/db-apply.mjs with the database owner's account. It holds no row, no address and no secret.
-- The first two scripts are not edited. This one adds columns, four tables and the four steps the app may run.

-- R45 and R46: the date setup ended. Empty until "Save and finish" or "Skip for now" sets it, once.
alter table households
  add column setup_ended_at timestamptz;

-- For Home once set up: when a member dismissed the line that confirms setup.
-- See 02_Specification/home-set-up.md, part 6. No step here sets it. That screen's own script adds the step.
alter table household_members
  add column setup_line_dismissed_at timestamptz;

-- One row for each saving. The name has 1 to 60 characters, with no spaces around it (R16, R17).
-- closed_at is empty here and is used by a later page.
-- created_at puts the rows in order on Home once set up (home-set-up.md, part 6).
create table savings (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint savings_name_not_empty check (length(btrim(name)) > 0),
  constraint savings_name_length check (char_length(name) <= 60),
  constraint savings_id_household_key unique (id, household_id)
);
create index savings_household_id_idx on savings (household_id, created_at);

-- One row for each amount a saving has had. A row is only ever added (R29).
-- R20 and R59: the amount is an exact decimal with two places, from 0 to 999,999,999.99.
-- R22 and R23: the date is not in the future, with one day of margin for a time zone ahead of the database's clock.
-- The margin rule stays true as time passes, so a stored row never becomes invalid.
-- R56: each row carries who entered it and when.
create table saving_balances (
  id uuid primary key default gen_random_uuid(),
  saving_id uuid not null,
  household_id uuid not null references households (id) on delete cascade,
  amount numeric(11, 2) not null,
  true_on date not null,
  entered_by uuid references people (id) on delete set null,
  entered_at timestamptz not null default now(),
  constraint saving_balances_amount_range check (amount >= 0 and amount < 1000000000),
  constraint saving_balances_true_on_range check (true_on >= date '1900-01-01' and true_on <= (now() at time zone 'UTC')::date + 1),
  constraint saving_balances_saving_fkey foreign key (saving_id, household_id) references savings (id, household_id) on delete cascade
);
create index saving_balances_saving_id_idx on saving_balances (saving_id, true_on, entered_at);

-- One row for each goal. The target is above 0 and under 1 billion (R42).
-- The table does not refuse a target date in the past: a goal's date passes as time goes on, and the row must stay valid.
create table goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  target_amount numeric(11, 2) not null,
  target_date date not null,
  created_at timestamptz not null default now(),
  constraint goals_name_not_empty check (length(btrim(name)) > 0),
  constraint goals_name_length check (char_length(name) <= 60),
  constraint goals_target_amount_range check (target_amount > 0 and target_amount < 1000000000),
  constraint goals_id_household_key unique (id, household_id)
);
create index goals_household_id_idx on goals (household_id, created_at);

-- One row for each saving that counts toward a goal.
-- R36: a saving appears once at most, so the database refuses a second goal for it, whatever the app sends.
-- The goal and the saving belong to the household on the row, so they belong to the same household.
create table goal_savings (
  goal_id uuid not null,
  saving_id uuid not null,
  household_id uuid not null references households (id) on delete cascade,
  constraint goal_savings_pkey primary key (saving_id),
  constraint goal_savings_goal_fkey foreign key (goal_id, household_id) references goals (id, household_id) on delete cascade,
  constraint goal_savings_saving_fkey foreign key (saving_id, household_id) references savings (id, household_id) on delete cascade
);
create index goal_savings_goal_id_idx on goal_savings (goal_id);

-- R57: the record of changes now also accepts a saving, a goal and the end of setup as the thing changed.
alter table change_log drop constraint change_log_item_check;
alter table change_log add constraint change_log_item_check check (item in ('household', 'saving', 'goal', 'setup'));
alter table change_log drop constraint change_log_field_check;
alter table change_log add constraint change_log_field_check check (field in ('name', 'ended'));

-- Access rules: each of the four tables carries its household on every row.
-- The database returns only the rows of a household the person belongs to.
-- The app may read them. It may not add, alter or remove one. It asks for each save through a step below.
alter table savings enable row level security;
alter table saving_balances enable row level security;
alter table goals enable row level security;
alter table goal_savings enable row level security;

create policy members_read_their_savings on savings
  for select to fledge_app
  using (exists (
    select 1 from household_members m
    where m.household_id = savings.household_id and m.person_id = current_person()
  ));

create policy members_read_their_saving_balances on saving_balances
  for select to fledge_app
  using (exists (
    select 1 from household_members m
    where m.household_id = saving_balances.household_id and m.person_id = current_person()
  ));

create policy members_read_their_goals on goals
  for select to fledge_app
  using (exists (
    select 1 from household_members m
    where m.household_id = goals.household_id and m.person_id = current_person()
  ));

create policy members_read_their_goal_savings on goal_savings
  for select to fledge_app
  using (exists (
    select 1 from household_members m
    where m.household_id = goal_savings.household_id and m.person_id = current_person()
  ));

-- The checks every step below starts with. It returns the signed-in person.
-- Access rules: only a member of the household may change it. The household row is locked,
-- so two members who save at the same moment are taken one after the other.
create function setup_member(p_household uuid) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.current_person();
begin
  if v_person is null or not exists (
    select 1 from public.household_members m where m.household_id = p_household and m.person_id = v_person
  ) then
    raise exception 'not a member of this household' using errcode = '42501';
  end if;
  perform 1 from public.households h where h.id = p_household for update;
  return v_person;
end
$$;

-- R16, R41 and R52: a name with the spaces around it removed. An empty one is refused here.
-- The table's own rule refuses a name over 60 characters.
create function entry_name(p_name text, p_what text) returns text
  language plpgsql immutable
  set search_path = pg_catalog, pg_temp
  as $$
declare
  v_name text := btrim(p_name, E' \t\n\r');
begin
  if v_name is null or v_name = '' then
    raise exception 'the name of a % cannot be empty', p_what using errcode = '23514';
  end if;
  return v_name;
end
$$;

-- R18, R52 and R59: an amount has two places at most. The database refuses a third and never rounds it away.
-- The table's own rule refuses an amount below zero, and one of 1 billion or more.
create function entry_amount(p_amount numeric) returns numeric
  language plpgsql immutable
  set search_path = pg_catalog, pg_temp
  as $$
begin
  if p_amount is null or p_amount <> round(p_amount, 2) then
    raise exception 'an amount has two places at most' using errcode = '23514';
  end if;
  if p_amount >= 1000000000 then
    raise exception 'an amount is under 1 billion' using errcode = '23514';
  end if;
  return p_amount;
end
$$;

-- R14, R24, R56 and R57: adds a household's first saving with its first balance, and records the save.
-- All three happen or none does: they run inside the caller's transaction.
-- It returns the new saving. It returns nothing, and adds nothing, when the household already has a saving (R24).
-- R4: a household with no name has not finished step 1, and is refused.
create function add_first_saving(p_household uuid, p_name text, p_amount numeric, p_true_on date) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.setup_member(p_household);
  v_name text := public.entry_name(p_name, 'saving');
  v_amount numeric := public.entry_amount(p_amount);
  v_saving uuid;
begin
  if p_true_on is null then
    raise exception 'a balance needs the date it was true' using errcode = '23514';
  end if;
  if exists (select 1 from public.households h where h.id = p_household and h.name is null) then
    raise exception 'step 1 is not finished' using errcode = '55000';
  end if;
  if exists (select 1 from public.savings s where s.household_id = p_household) then
    return null;
  end if;
  insert into public.savings (household_id, name) values (p_household, v_name) returning id into v_saving;
  insert into public.saving_balances (saving_id, household_id, amount, true_on, entered_by)
  values (v_saving, p_household, v_amount, p_true_on, v_person);
  insert into public.change_log (household_id, person_id, item, field, "before", "after")
  values (p_household, v_person, 'saving', 'name', null, v_name);
  return v_saving;
end
$$;

-- R27 to R30 and R57: changes the first saving while setup has not ended, and records the save of its name.
-- R28: a changed name keeps every balance. R29: a changed amount or date adds a balance, and alters none.
-- R30: a save with the current amount and date adds no balance. R26 says which balance is the current one.
-- It returns true when a balance was added. Once setup has ended, the saving is changed from Home once set up.
create function change_first_saving(p_household uuid, p_name text, p_amount numeric, p_true_on date) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.setup_member(p_household);
  v_name text := public.entry_name(p_name, 'saving');
  v_amount numeric := public.entry_amount(p_amount);
  v_saving uuid;
  v_before text;
  v_current record;
begin
  if p_true_on is null then
    raise exception 'a balance needs the date it was true' using errcode = '23514';
  end if;
  if exists (select 1 from public.households h where h.id = p_household and h.setup_ended_at is not null) then
    raise exception 'setup has ended' using errcode = '55000';
  end if;
  select s.id, s.name into v_saving, v_before
  from public.savings s where s.household_id = p_household
  order by s.created_at, s.id limit 1;
  if v_saving is null then
    raise exception 'the household has no saving to change' using errcode = '55000';
  end if;
  update public.savings set name = v_name where id = v_saving;
  insert into public.change_log (household_id, person_id, item, field, "before", "after")
  values (p_household, v_person, 'saving', 'name', v_before, v_name);
  select b.amount, b.true_on into v_current
  from public.saving_balances b where b.saving_id = v_saving
  order by b.true_on desc, b.entered_at desc, b.id desc limit 1;
  if found and v_current.amount = v_amount and v_current.true_on = p_true_on then
    return false;
  end if;
  insert into public.saving_balances (saving_id, household_id, amount, true_on, entered_by)
  values (v_saving, p_household, v_amount, p_true_on, v_person);
  return true;
end
$$;

-- R38, R45 and R57: adds the first goal with its ticked savings, ends setup, and records the save.
-- All of it happens or none does. It returns the new goal.
-- It returns nothing, and saves nothing, when setup has already ended (R46: the date is set once).
-- R4: a household with no saving has not finished step 2, and is refused.
-- R36: a ticked saving that counts toward another goal, or belongs to another household, is refused by the table.
-- The target date is checked by the app and not here, as part 6 of the specification says.
create function set_first_goal(p_household uuid, p_name text, p_target numeric, p_target_date date, p_savings uuid[]) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.setup_member(p_household);
  v_name text := public.entry_name(p_name, 'goal');
  v_target numeric := public.entry_amount(p_target);
  v_goal uuid;
begin
  if p_target_date is null then
    raise exception 'a goal needs a target date' using errcode = '23514';
  end if;
  if exists (select 1 from public.households h where h.id = p_household and h.setup_ended_at is not null) then
    return null;
  end if;
  if not exists (select 1 from public.savings s where s.household_id = p_household) then
    raise exception 'step 2 is not finished' using errcode = '55000';
  end if;
  insert into public.goals (household_id, name, target_amount, target_date)
  values (p_household, v_name, v_target, p_target_date) returning id into v_goal;
  insert into public.goal_savings (goal_id, saving_id, household_id)
  select v_goal, picked.saving_id, p_household
  from (select distinct unnest(coalesce(p_savings, '{}'::uuid[])) as saving_id) picked;
  update public.households set setup_ended_at = now() where id = p_household;
  insert into public.change_log (household_id, person_id, item, field, "before", "after")
  values (p_household, v_person, 'goal', 'name', null, v_name);
  return v_goal;
end
$$;

-- R39, R45 and R57: ends setup with no goal, and records the skip. Both happen or neither does.
-- It returns false, and changes nothing, when setup has already ended (R46).
create function skip_first_goal(p_household uuid) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.setup_member(p_household);
begin
  if exists (select 1 from public.households h where h.id = p_household and h.setup_ended_at is not null) then
    return false;
  end if;
  if not exists (select 1 from public.savings s where s.household_id = p_household) then
    raise exception 'step 2 is not finished' using errcode = '55000';
  end if;
  update public.households set setup_ended_at = now() where id = p_household;
  insert into public.change_log (household_id, person_id, item, field, "before", "after")
  values (p_household, v_person, 'setup', 'ended', null, 'goal skipped');
  return true;
end
$$;

revoke all on function setup_member(uuid) from public;
revoke all on function entry_name(text, text) from public;
revoke all on function entry_amount(numeric) from public;
revoke all on function add_first_saving(uuid, text, numeric, date) from public;
revoke all on function change_first_saving(uuid, text, numeric, date) from public;
revoke all on function set_first_goal(uuid, text, numeric, date, uuid[]) from public;
revoke all on function skip_first_goal(uuid) from public;

-- The app may read the four tables, under the rules above. No account the app uses can alter or remove a balance.
grant select on savings, saving_balances, goals, goal_savings to fledge_app;
grant execute on function add_first_saving(uuid, text, numeric, date) to fledge_app;
grant execute on function change_first_saving(uuid, text, numeric, date) to fledge_app;
grant execute on function set_first_goal(uuid, text, numeric, date, uuid[]) to fledge_app;
grant execute on function skip_first_goal(uuid) to fledge_app;
