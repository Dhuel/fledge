// The owner's commands for the invitation list (R29 to R33). The list decides who can sign in.
// The database is named by DATABASE_URL in the terminal that runs this. Use the database owner's account.
// The email address is typed when the command asks for it. It is never written in a file or on the command line (R32).
//
//   node scripts/invitations.mjs add --new-household        add an address, starting a new household
//   node scripts/invitations.mjs add --household "Name"     add an address to a household that has a name
//   node scripts/invitations.mjs remove                     take an address off the list and end its sessions
//   node scripts/invitations.mjs list                       show the list
import { createInterface } from 'node:readline';

const ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A mistake the owner can fix: the message is shown, with no stack of code under it.
export class CommandError extends Error {}

function cleanAddress(typed) {
  const email = String(typed ?? '').trim();
  if (!ADDRESS.test(email)) throw new CommandError('That is not an email address. Nothing was changed.');
  return email;
}

async function inTransaction(client, work) {
  await client.query('begin');
  try {
    const result = await work();
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  }
}

// R29: adds an address. `household` is { new: true }, or { name } for a household that already has that name.
export async function addInvitation(client, { email: typed, household }) {
  const email = cleanAddress(typed);
  if (!household?.new && !household?.name) throw new CommandError('Say which household the address joins: --new-household, or --household "Name".');
  return inTransaction(client, async () => {
    const existing = await client.query('select 1 from invitations where lower(email) = lower($1)', [email]);
    if (existing.rows.length) throw new CommandError('That address is already on the invitation list. Nothing was changed.');
    let householdId = null;
    if (household.new) {
      // A new household has no name until its first person names it.
      householdId = (await client.query('insert into households default values returning id')).rows[0].id;
    } else {
      const found = await client.query('select id from households where lower(name) = lower($1)', [household.name.trim()]);
      if (found.rows.length === 0) throw new CommandError(`No household is named "${household.name}". Nothing was changed.`);
      if (found.rows.length > 1) throw new CommandError(`More than one household is named "${household.name}". Nothing was changed.`);
      householdId = found.rows[0].id;
    }
    await client.query('insert into invitations (email, household_id) values ($1, $2)', [email, householdId]);
    return { email, householdId };
  });
}

// R30: takes an address off the list and ends that person's open sessions at once.
// R31: nothing else is deleted. The person's record and the household's records stay.
export async function removeInvitation(client, typed) {
  const email = cleanAddress(typed);
  return inTransaction(client, async () => {
    const removed = await client.query('delete from invitations where lower(email) = lower($1)', [email]);
    if (removed.rowCount === 0) throw new CommandError('That address is not on the invitation list. Nothing was changed.');
    const ended = await client.query('delete from sessions where person_id in (select id from people where lower(email) = lower($1))', [email]);
    return { email, sessionsEnded: ended.rowCount };
  });
}

export async function listInvitations(client) {
  const { rows } = await client.query('select i.email, h.name as household, i.accepted_at from invitations i join households h on h.id = i.household_id order by i.created_at');
  return rows;
}

// Reads the command line. A word that is not a known choice is refused, so an address cannot be given there.
export function readArguments(argv) {
  const [command, ...rest] = argv;
  const options = { command, household: null };
  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i] === '--new-household' && command === 'add') options.household = { new: true };
    else if (rest[i] === '--household' && command === 'add' && rest[i + 1]) { options.household = { name: rest[i + 1] }; i += 1; }
    else throw new CommandError(`"${rest[i]}" is not understood here. The email address is typed when the command asks for it.`);
  }
  if (!['add', 'remove', 'list'].includes(command)) throw new CommandError('Use one of: add --new-household, add --household "Name", remove, list.');
  if (command === 'add' && !options.household) throw new CommandError('Say which household the address joins: --new-household, or --household "Name".');
  return options;
}

function ask(question) {
  const reader = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY === true });
  return new Promise((done) => {
    let answered = false;
    reader.question(question, (answer) => { answered = true; reader.close(); done(answer); });
    reader.once('close', () => { if (!answered) done(''); });
  });
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  let client = null;
  try {
    const options = readArguments(process.argv.slice(2));
    if (!process.env.DATABASE_URL) throw new CommandError('DATABASE_URL is not set in this terminal. Set it to the database owner\'s connection, then run this again.');
    const typed = options.command === 'list' ? '' : await ask('Email address: ');
    const { default: pg } = await import('pg');
    client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    if (options.command === 'add') {
      const added = await addInvitation(client, { email: typed, household: options.household });
      console.log(`Added ${added.email} to the invitation list. ${options.household.new ? 'It starts a new household.' : `It joins "${options.household.name}".`}`);
    } else if (options.command === 'remove') {
      const removed = await removeInvitation(client, typed);
      console.log(`Removed ${removed.email} from the invitation list. Open sessions ended: ${removed.sessionsEnded}. Nothing else was deleted.`);
    } else {
      const list = await listInvitations(client);
      for (const row of list) console.log(`${row.email}  |  ${row.household ?? 'household with no name yet'}  |  ${row.accepted_at ? 'has signed in' : 'has not signed in'}`);
      console.log(`${list.length} address(es) on the invitation list.`);
    }
  } catch (error) {
    console.error(error instanceof CommandError ? error.message : `The command failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (client) await client.end().catch(() => {});
  }
}
