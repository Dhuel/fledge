// A stand-in for the savings table, for the tests of Home only.
// The specification leaves that table to the next versioned script, and Home must still show a household that has a saving.
// The columns are the ones drawn on the Database record. Nothing here reaches a real database.
const MAKE = `
create table if not exists savings (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households (id) on delete cascade,
  name text not null,
  closed_at timestamptz
);
alter table savings enable row level security;
drop policy if exists members_read_their_savings on savings;
create policy members_read_their_savings on savings
  for select to fledge_app
  using (exists (
    select 1 from household_members m
    where m.household_id = savings.household_id and m.person_id = current_person()
  ));
grant select on savings to fledge_app;
`;

// Gives one household a saving, making the stand-in table the first time.
export async function addSaving(app, householdId) {
  await app.db.owner.query(MAKE);
  await app.rows('insert into savings (household_id, name) values ($1, $2)', [householdId, 'Test Saving']);
}
