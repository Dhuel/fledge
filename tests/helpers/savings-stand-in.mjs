// Gives a household a saving without going through the step 2 form, for the tests of Home and for the gallery.
// The savings table is made by the third versioned script. This file once made a stand-in for it, and keeps its name.
// The row is written as the database owner. Nothing here reaches a real database.

// Gives one household a saving named "Test Saving", with one balance of 100.00 dated yesterday.
// It returns the saving's identifier.
export async function addSaving(app, householdId, { name = 'Test Saving', amount = '100.00' } = {}) {
  const [{ id }] = await app.rows('insert into savings (household_id, name) values ($1, $2) returning id', [householdId, name]);
  await app.rows("insert into saving_balances (saving_id, household_id, amount, true_on) values ($1, $2, $3, (now() at time zone 'UTC')::date - 1)", [id, householdId, amount]);
  return id;
}
