import { betterAuth } from 'better-auth';
import type { Pool } from 'pg';
import { REFUSAL_COOKIE, REFUSAL_SECONDS, sealRefusal } from './refusal.ts';
import type { RefusalReason } from './refusal.ts';

// Sign-in, set up to the specification in 02_Specification/sign-in.md. The R numbers point at its requirements.
export type SignInSettings = {
  pool: Pool;
  baseURL: string;
  secret: string;
  googleClientId: string;
  googleClientSecret: string;
};

export const SESSION_SECONDS = 7 * 24 * 60 * 60;

// Where sign-in sends a person. The library adds an error code to the refused address, and never an email address.
export const AFTER_SIGN_IN = { callbackURL: '/', newUserCallbackURL: '/welcome', errorCallbackURL: '/not-invited' };

// The library names a column in its own style. The database names it in lower case with underscores.
const columns = <K extends string>(...fields: K[]) =>
  Object.fromEntries(fields.map((field) => [field, field.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)])) as Record<K, string>;

// R18 and R1: nothing Google returns is kept with the linked account, and no password.
const withoutTokens = <T extends object>(account: T) => ({
  ...account,
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
  scope: null,
  password: null,
});

// R19: the Google picture is dropped before a person is saved.
const withoutPicture = <T extends object>(person: T) => ({ ...person, image: undefined });

// R28: a session keeps no network address and no browser description.
const withoutBrowser = <T extends object>(session: T) => ({ ...session, ipAddress: null, userAgent: null });

export function createAuth(settings: SignInSettings) {
  const { pool } = settings;
  const secure = settings.baseURL.startsWith('https://');

  return betterAuth({
    baseURL: settings.baseURL,
    secret: settings.secret,
    database: pool,
    // R20: usage reporting is off unless switched on. It is also set off by name.
    telemetry: { enabled: false },
    // R1: no password sign-in.
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: {
        clientId: settings.googleClientId,
        clientSecret: settings.googleClientSecret,
        // R2: the library asks for the basic profile and the email address. Nothing is added to that.
        includeGrantedScopes: false,
        // R5: a later sign-in updates the name.
        overrideUserInfoOnSignIn: true,
        mapProfileToUser: () => ({ image: undefined }),
      },
    },
    // A person who meets an error the screens do not cover returns to the sign-in screen.
    onAPIError: { errorURL: '/sign-in' },
    advanced: {
      // Identifiers are made by the database. The start-up check of the tables is off,
      // because it asks for a picture column that Fledge leaves out on purpose (R19).
      database: { generateId: false, validateSchema: false },
    },
    // R14: a session ends after 7 days without use, and every use gives it 7 more.
    // No copy of the session is kept in the cookie, so ending a session in the database ends it at once (R30).
    session: {
      modelName: 'sessions',
      expiresIn: SESSION_SECONDS,
      updateAge: 0,
      fields: { userId: 'person_id', ...columns('expiresAt', 'createdAt', 'updatedAt', 'ipAddress', 'userAgent') },
    },
    user: {
      modelName: 'people',
      fields: columns('emailVerified', 'createdAt', 'updatedAt'),
      // The invitation check. The library runs it before it makes a person, and at every later sign-in.
      validateUserInfo: async (data, ctx) => {
        const profile = data.source.oauth?.profile ?? {};
        const fromGoogle = data.source.method === 'oauth' && data.source.oauth?.providerId === 'google';
        // The address as Google gave it, for the record and the refused screen (R8).
        const email = typeof profile.email === 'string' ? profile.email : (data.user.email ?? '');
        let reason: RefusalReason | null = null;
        if (!fromGoogle || !email) reason = 'not_on_list';
        // R25: an address Google has not verified is refused, even if it is on the list.
        else if (data.user.emailVerified !== true || profile.email_verified !== true) reason = 'not_verified';
        // R3: capital letters make no difference. The database compares the addresses in lower case.
        else if (!(await pool.query('select invitation_exists($1) as invited', [email])).rows[0].invited) reason = 'not_on_list';
        if (!reason) return;
        // R6: nothing is made for a refused person. R7: the refusal is recorded.
        await pool.query('select record_refused_sign_in($1, $2)', [email, reason]);
        ctx.setCookie(REFUSAL_COOKIE, sealRefusal({ email, reason }, settings.secret), { path: '/', httpOnly: true, secure, sameSite: 'lax', maxAge: REFUSAL_SECONDS });
        return { error: reason === 'not_verified' ? 'not_verified' : 'not_invited' };
      },
    },
    account: {
      modelName: 'linked_accounts',
      fields: { userId: 'person_id', providerId: 'provider', accountId: 'account_id', ...columns('accessToken', 'refreshToken', 'idToken', 'accessTokenExpiresAt', 'refreshTokenExpiresAt', 'createdAt', 'updatedAt') },
    },
    verification: { modelName: 'verifications', fields: columns('expiresAt', 'createdAt', 'updatedAt') },
    // Steps of Fledge's own that the library runs before each save.
    databaseHooks: {
      user: {
        create: { before: async (person) => ({ data: withoutPicture(person) }) },
        update: { before: async (person) => ({ data: withoutPicture(person) }) },
      },
      account: {
        create: { before: async (account) => ({ data: withoutTokens(account) }) },
        update: { before: async (account) => ({ data: withoutTokens(account) }) },
      },
      session: {
        create: {
          before: async (session) => {
            // The list is checked again as the session is made, so no path makes a session for an address off the list.
            // The same step joins the person to their household on a first sign-in (R12) and records the time (R5).
            const { rows } = await pool.query('select sign_in_person($1) as allowed', [session.userId]);
            if (!rows[0].allowed) return false;
            return { data: withoutBrowser(session) };
          },
        },
        update: { before: async (session) => ({ data: withoutBrowser(session) }) },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
