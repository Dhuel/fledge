import { getPool } from '@/lib/db.ts';
import { setupOf } from '@/lib/households.ts';
import { fromThisSite, seeOther } from '@/lib/requests.ts';
import { dismissSetupLine } from '@/lib/saves.ts';
import { currentPerson } from '@/lib/session.ts';

// "Dismiss" on the line that confirms setup. The R numbers point at 02_Specification/home-set-up.md.
// R12: it opens the same Home without the line. It is a plain form, so it works with page scripts switched off.
// R13 and R14: the line is dismissed for the signed-in member only, and the database keeps it so on every device.
// R96: it is not a change to the household, and nothing is written in the record of changes.
export async function POST(request: Request) {
  // R91: a request from another site is refused. The proxy refuses it first, and this is the second check.
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const person = await currentPerson();
  if (!person) return seeOther('/sign-in');
  const setup = await setupOf(getPool(), person.id);
  // Before setup has ended there is no line to dismiss, and Home shows the current step.
  if (setup?.ended) await dismissSetupLine(getPool(), person.id, setup.household.id);
  return seeOther('/');
}
