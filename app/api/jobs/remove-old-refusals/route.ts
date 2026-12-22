import { getPool } from '@/lib/db.ts';

// R26: the daily job. It removes each refusal record 30 days after it was made. The schedule is in vercel.json.
// It takes nothing from the request and says nothing about what it removed, so opening it by hand does no harm.
// It runs when asked, never when the app is built.
export const dynamic = 'force-dynamic';

export async function GET() {
  await getPool().query('select remove_old_refused_sign_ins()');
  return new Response('Done', { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
