import { createHash, timingSafeEqual } from 'node:crypto';
import type { Pool } from 'pg';

// R34: the daily job runs only for a request that carries its secret.
// The hosting provider sends the value of this setting with each scheduled request, as "Bearer" and the value.
// The name is the one Vercel uses. Its value is never in the repository (R21).
export const JOB_SETTING = 'CRON_SECRET';

export const jobSetting = (): string | undefined => process.env[JOB_SETTING];

const digest = (value: string) => createHash('sha256').update(value).digest();

// True only when the setting has a value and the request carries exactly that value.
// A missing or empty setting refuses every request, so the job is never open by accident.
// Both sides are hashed and then compared in constant time, so the answer's timing says nothing about the value.
export function carriesJobSecret(request: Request, setting: string | undefined): boolean {
  if (!setting) return false;
  const sent = request.headers.get('authorization') ?? '';
  return timingSafeEqual(digest(sent), digest(`Bearer ${setting}`));
}

// R26: removes each refusal record 30 days after it was made.
// The reply says nothing about what was removed, or why a request was refused.
export async function removeOldRefusals(request: Request, pool: Pool, setting: string | undefined): Promise<Response> {
  const headers = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' };
  if (!carriesJobSecret(request, setting)) return new Response('Refused', { status: 401, headers });
  await pool.query('select remove_old_refused_sign_ins()');
  return new Response('Done', { headers });
}
