import { getPool } from './db.ts';
import { createAuth } from './sign-in/auth.ts';
import type { Auth } from './sign-in/auth.ts';

// The five settings sign-in needs, from part 7 of the specification. Their values are never in the repository (R21).
const NAMES = ['DATABASE_URL', 'BETTER_AUTH_URL', 'BETTER_AUTH_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'] as const;

function setting(name: (typeof NAMES)[number]): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Sign-in needs it. See docs/SETTINGS.md.`);
  return value;
}

// Sign-in as the app loads it. A missing setting stops it and is named, so the app never runs half set up.
export function loadAuth(): Auth {
  for (const name of NAMES) setting(name);
  return createAuth({
    pool: getPool(),
    baseURL: setting('BETTER_AUTH_URL'),
    secret: setting('BETTER_AUTH_SECRET'),
    googleClientId: setting('GOOGLE_CLIENT_ID'),
    googleClientSecret: setting('GOOGLE_CLIENT_SECRET'),
  });
}

const store = globalThis as typeof globalThis & { fledgeAuth?: Auth };

// Made on first use, not when the app is built, so building needs no setting.
export function getAuth(): Auth {
  store.fledgeAuth ??= loadAuth();
  return store.fledgeAuth;
}

export function appOrigin(): string {
  return new URL(setting('BETTER_AUTH_URL')).origin;
}

export function signingSecret(): string {
  return setting('BETTER_AUTH_SECRET');
}
