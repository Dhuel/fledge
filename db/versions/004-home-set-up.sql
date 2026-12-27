-- Version 004: the five forms used after setup, and "Dismiss". See 02_Specification/home-set-up.md, part 6.
-- Run by scripts/db-apply.mjs with the database owner's account. It holds no row, no address and no secret.
-- The first three scripts are not edited. The third script already made the three columns part 6 names.
-- This one adds the steps the app may run, and widens the record of changes.

-- R95: the record of changes now also accepts a goal's target and date, and a saving's goal, as the value changed.
alter table change_log drop constraint change_log_field_check;
alter table change_log add constraint change_log_field_check check (field in ('name', 'ended', 'target_amount', 'target_date', 'goal'));

-- R62 and R95: two savings may share a name, so a row says which saving or goal it is about.
-- It is empty on the rows about a household, and on the rows the first three scripts wrote.
-- It names no table, so a row is kept when its saving or goal is later removed.
alter table change_log
  add column item_id uuid;

-- The checks every step below starts with. It returns the signed-in person.
-- Access rules: only a member of the household may change it, and the household row is locked (setup_member).
-- R52: before setup has ended, these steps save nothing.
create function ended_member(p_household uuid) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.setup_member(p_household);
begin
  if not exists (select 1 from public.households h where h.id = p_household and h.setup_ended_at is not null) then
    raise exception 'setup has not ended' using errcode = '55000';
  end if;
  return v_person;
end
$$;

-- R76 and R95: sets the one goal a saving counts toward, or none, and records the change when there is one.
-- A move is one step: off the first goal and onto the second. The values recorded are the two goals.
-- The table refuses a goal of another household.
create function move_saving(p_household uuid, p_person uuid, p_saving uuid, p_goal uuid) returns void
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_before uuid;
begin
  select g.goal_id into v_before from public.goal_savings g where g.saving_id = p_saving;
  if v_before is not distinct from p_goal then
    return;
  end if;
  delete from public.goal_savings where saving_id = p_saving;
  if p_goal is not null then
    insert into public.goal_savings (goal_id, saving_id, household_id) values (p_goal, p_saving, p_household);
  end if;
  insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
  values (p_household, p_person, 'saving', p_saving, 'goal', v_before::text, p_goal::text);
end
$$;

-- R61, R62, R94 and R95: adds a saving with its first balance and its goal, and records the save.
-- All of it happens or none does: it runs inside the caller's transaction. It returns the new saving.
-- A household may have many savings, and two may share a name.
create function add_saving(p_household uuid, p_name text, p_amount numeric, p_true_on date, p_goal uuid) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.ended_member(p_household);
  v_name text := public.entry_name(p_name, 'saving');
  v_amount numeric := public.entry_amount(p_amount);
  v_saving uuid;
begin
  if p_true_on is null then
    raise exception 'a balance needs the date it was true' using errcode = '23514';
  end if;
  insert into public.savings (household_id, name) values (p_household, v_name) returning id into v_saving;
  insert into public.saving_balances (saving_id, household_id, amount, true_on, entered_by)
  values (v_saving, p_household, v_amount, p_true_on, v_person);
  insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
  values (p_household, v_person, 'saving', v_saving, 'name', null, v_name);
  perform public.move_saving(p_household, v_person, v_saving, p_goal);
  return v_saving;
end
$$;

-- R67 to R69 and R94: adds a balance to a saving of the household. No earlier balance is altered or removed.
-- R68: a save with the amount and the date of the current amount adds nothing, and returns false.
-- R16 says which balance is the current one. A balance carries who entered it and when, so it is not recorded again.
create function add_balance(p_household uuid, p_saving uuid, p_amount numeric, p_true_on date) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.ended_member(p_household);
  v_amount numeric := public.entry_amount(p_amount);
  v_current record;
begin
  if p_true_on is null then
    raise exception 'a balance needs the date it was true' using errcode = '23514';
  end if;
  if not exists (select 1 from public.savings s where s.id = p_saving and s.household_id = p_household) then
    raise exception 'the household has no such saving' using errcode = 'P0002';
  end if;
  select b.amount, b.true_on into v_current
  from public.saving_balances b where b.saving_id = p_saving
  order by b.true_on desc, b.entered_at desc, b.id desc limit 1;
  if found and v_current.amount = v_amount and v_current.true_on = p_true_on then
    return false;
  end if;
  insert into public.saving_balances (saving_id, household_id, amount, true_on, entered_by)
  values (p_saving, p_household, v_amount, p_true_on, v_person);
  return true;
end
$$;

-- R75, R76 and R95: renames a saving of the household and sets its goal, and records both.
-- Every balance is kept. Every save of a name is recorded, even an unchanged one.
create function change_saving(p_household uuid, p_saving uuid, p_name text, p_goal uuid) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.ended_member(p_household);
  v_name text := public.entry_name(p_name, 'saving');
  v_before text;
begin
  select s.name into v_before from public.savings s where s.id = p_saving and s.household_id = p_household for update;
  if not found then
    raise exception 'the household has no such saving' using errcode = 'P0002';
  end if;
  update public.savings set name = v_name where id = p_saving;
  insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
  values (p_household, v_person, 'saving', p_saving, 'name', v_before, v_name);
  perform public.move_saving(p_household, v_person, p_saving, p_goal);
  return true;
end
$$;

-- R83 and R95: adds a goal with its ticked savings, and records the save. All of it happens or none does.
-- R80: a ticked saving that counts toward another goal, or belongs to another household, is refused by the table.
-- The target date is checked by the app and not here, as part 6 of the specification says. It returns the new goal.
create function add_goal(p_household uuid, p_name text, p_target numeric, p_target_date date, p_savings uuid[]) returns uuid
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.ended_member(p_household);
  v_name text := public.entry_name(p_name, 'goal');
  v_target numeric := public.entry_amount(p_target);
  v_goal uuid;
  v_saving uuid;
begin
  if p_target_date is null then
    raise exception 'a goal needs a target date' using errcode = '23514';
  end if;
  insert into public.goals (household_id, name, target_amount, target_date)
  values (p_household, v_name, v_target, p_target_date) returning id into v_goal;
  insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
  values (p_household, v_person, 'goal', v_goal, 'name', null, v_name);
  for v_saving in select distinct unnest(coalesce(p_savings, '{}'::uuid[])) order by 1 loop
    insert into public.goal_savings (goal_id, saving_id, household_id) values (v_goal, v_saving, p_household);
    insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
    values (p_household, v_person, 'saving', v_saving, 'goal', null, v_goal::text);
  end loop;
  return v_goal;
end
$$;

-- R86 and R95: changes a goal of the household, and records the save.
-- Each ticked saving counts toward the goal, and each one not ticked no longer does.
-- R88: a ticked saving that counts toward another goal is refused by the table, and then nothing is saved.
-- The name is recorded on every save. The target and the date are recorded when they change.
create function change_goal(p_household uuid, p_goal uuid, p_name text, p_target numeric, p_target_date date, p_savings uuid[]) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.ended_member(p_household);
  v_name text := public.entry_name(p_name, 'goal');
  v_target numeric := public.entry_amount(p_target);
  v_before record;
  v_ticked uuid[] := coalesce(p_savings, '{}'::uuid[]);
  v_saving uuid;
begin
  if p_target_date is null then
    raise exception 'a goal needs a target date' using errcode = '23514';
  end if;
  select g.name, g.target_amount, g.target_date into v_before
  from public.goals g where g.id = p_goal and g.household_id = p_household for update;
  if not found then
    raise exception 'the household has no such goal' using errcode = 'P0002';
  end if;
  update public.goals set name = v_name, target_amount = v_target, target_date = p_target_date where id = p_goal;
  insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
  values (p_household, v_person, 'goal', p_goal, 'name', v_before.name, v_name);
  if v_before.target_amount <> v_target then
    insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
    values (p_household, v_person, 'goal', p_goal, 'target_amount', v_before.target_amount::text, round(v_target, 2)::text);
  end if;
  if v_before.target_date <> p_target_date then
    insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
    values (p_household, v_person, 'goal', p_goal, 'target_date', v_before.target_date::text, p_target_date::text);
  end if;
  for v_saving in select g.saving_id from public.goal_savings g where g.goal_id = p_goal and g.saving_id <> all (v_ticked) order by 1 loop
    perform public.move_saving(p_household, v_person, v_saving, null);
  end loop;
  for v_saving in
    select distinct picked.id from unnest(v_ticked) as picked (id)
    where not exists (select 1 from public.goal_savings g where g.goal_id = p_goal and g.saving_id = picked.id) order by 1
  loop
    insert into public.goal_savings (goal_id, saving_id, household_id) values (p_goal, v_saving, p_household);
    insert into public.change_log (household_id, person_id, item, item_id, field, "before", "after")
    values (p_household, v_person, 'saving', v_saving, 'goal', null, p_goal::text);
  end loop;
  return true;
end
$$;

-- R12 to R14: dismisses the line that confirms setup, for the signed-in member only, on every device.
-- It returns false, and changes nothing, when that member had already dismissed it.
-- R96: it is not a change to the household, so nothing is written in the record of changes.
create function dismiss_setup_line(p_household uuid) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, public, pg_temp
  as $$
declare
  v_person uuid := public.ended_member(p_household);
begin
  update public.household_members set setup_line_dismissed_at = now()
  where household_id = p_household and person_id = v_person and setup_line_dismissed_at is null;
  return found;
end
$$;

revoke all on function ended_member(uuid) from public;
revoke all on function move_saving(uuid, uuid, uuid, uuid) from public;
revoke all on function add_saving(uuid, text, numeric, date, uuid) from public;
revoke all on function add_balance(uuid, uuid, numeric, date) from public;
revoke all on function change_saving(uuid, uuid, text, uuid) from public;
revoke all on function add_goal(uuid, text, numeric, date, uuid[]) from public;
revoke all on function change_goal(uuid, uuid, text, numeric, date, uuid[]) from public;
revoke all on function dismiss_setup_line(uuid) from public;

-- The app may run the six steps. It may not run the two helpers, and it still cannot write to any of these tables.
grant execute on function add_saving(uuid, text, numeric, date, uuid) to fledge_app;
grant execute on function add_balance(uuid, uuid, numeric, date) to fledge_app;
grant execute on function change_saving(uuid, uuid, text, uuid) to fledge_app;
grant execute on function add_goal(uuid, text, numeric, date, uuid[]) to fledge_app;
grant execute on function change_goal(uuid, uuid, text, numeric, date, uuid[]) to fledge_app;
grant execute on function dismiss_setup_line(uuid) to fledge_app;
