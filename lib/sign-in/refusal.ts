import { createHmac, timingSafeEqual } from 'node:crypto';

// A refused person has no session, so the refused screen cannot look them up.
// The address Google gave is carried to that screen in a short-lived cookie that page scripts cannot read.
// It is signed, so the screen shows only an address that sign-in itself put there (R8, R24).
export const REFUSAL_COOKIE = 'fledge_refused';
export const REFUSAL_SECONDS = 10 * 60;

export type RefusalReason = 'not_on_list' | 'not_verified';
export type Refusal = { email: string; reason: RefusalReason };

const sign = (body: string, secret: string) => createHmac('sha256', secret).update(`fledge-refusal:${body}`).digest('base64url');

export function sealRefusal(refusal: Refusal, secret: string): string {
  const body = Buffer.from(JSON.stringify(refusal)).toString('base64url');
  return `${body}.${sign(body, secret)}`;
}

export function openRefusal(value: string | undefined, secret: string): Refusal | null {
  if (!value) return null;
  const [body, signature, ...rest] = value.split('.');
  if (!body || !signature || rest.length) return null;
  const expected = Buffer.from(sign(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const found = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof found.email !== 'string' || (found.reason !== 'not_on_list' && found.reason !== 'not_verified')) return null;
    return { email: found.email, reason: found.reason };
  } catch {
    return null;
  }
}
