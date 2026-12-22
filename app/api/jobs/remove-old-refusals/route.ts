import { getPool } from '@/lib/db.ts';
import { jobSetting, removeOldRefusals } from '@/lib/jobs.ts';

// R26: the daily job. It removes each refusal record 30 days after it was made. The schedule is in vercel.json.
// R34: it runs only for a request that carries its secret. Any other request is refused, and nothing is removed.

// It runs when asked, never when the app is built.
export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  return removeOldRefusals(request, getPool(), jobSetting());
}
