// Takes a household through setup and the saves that follow it, without the forms, for the tests of Home and for the gallery.
// Each save is made by the step the app itself runs, for the member named, so every rule of the database still holds.
// The connection is the database owner's, and the step is told who is asking. Nothing here reaches a real database.

// A day counted from today, on the clock every copy of the app shares.
export const day = (offset) => { const now = new Date(); return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)).toISOString().slice(0, 10); };

// Runs one step for one member of a household, and returns what the step answered.
export async function asMember(app, personId, sql, params) {
  const client = await app.db.owner.connect();
  try {
    await client.query('begin');
    await client.query("select set_config('fledge.person_id', $1, true)", [personId]);
    const { rows } = await client.query(sql, params);
    await client.query('commit');
    return rows[0]?.made ?? null;
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export const saves = {
  addSaving: (app, personId, householdId, { name = 'Test Saving Two', amount = '50', on = day(-1), goal = null } = {}) => asMember(app, personId, 'select add_saving($1, $2, $3::numeric, $4::date, $5::uuid) as made', [householdId, name, amount, on, goal]),
  addBalance: (app, personId, householdId, saving, amount, on = day(0)) => asMember(app, personId, 'select add_balance($1, $2, $3::numeric, $4::date) as made', [householdId, saving, amount, on]),
  addGoal: (app, personId, householdId, { name = 'Test Goal Two', target = '200', on = day(60), savings = [] } = {}) => asMember(app, personId, 'select add_goal($1, $2, $3::numeric, $4::date, $5::uuid[]) as made', [householdId, name, target, on, savings]),
};

// Ends setup for a household that has a name: its first saving, then its first goal or the skip.
// With a goal, the first saving counts toward it. It returns the saving and the goal.
export async function endSetup(app, householdId, personId, { goal = true, saving = 'Test Saving', amount = '100', on = day(-1), goalName = 'Test Goal', target = '500', targetOn = day(30), ticked = true } = {}) {
  const savingId = await asMember(app, personId, 'select add_first_saving($1, $2, $3::numeric, $4::date) as made', [householdId, saving, amount, on]);
  const goalId = goal
    ? await asMember(app, personId, 'select set_first_goal($1, $2, $3::numeric, $4::date, $5::uuid[]) as made', [householdId, goalName, target, targetOn, ticked ? [savingId] : []])
    : (await asMember(app, personId, 'select skip_first_goal($1) as made', [householdId]), null);
  return { savingId, goalId };
}
