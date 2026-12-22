// A stand-in for Google, for the tests only. The real Google is never reached.
// Sign-in asks Google to swap a code for tokens. Here the code itself carries what the stand-in should answer,
// so a test decides the name, the address and whether the address is verified.
// Any request to a place other than this computer is refused, so a test cannot reach an outside service.

// What the stand-in sends that Fledge must not keep. The two token values are plain words, not real tokens.
export const STAND_IN = {
  accessToken: ['stand-in', 'access', 'value'].join('-'),
  refreshToken: ['stand-in', 'refresh', 'value'].join('-'),
  picture: 'https://pictures.example/stand-in-picture.png',
};

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

// The code a test hands to the callback, in place of the one Google would send.
export function codeFor(claims) {
  return encode(claims);
}

function tokenReply(code) {
  const claims = JSON.parse(Buffer.from(code, 'base64url').toString('utf8'));
  const now = Math.floor(Date.now() / 1000);
  const body = { iss: 'https://accounts.google.com', aud: process.env.GOOGLE_CLIENT_ID ?? 'stand-in-client', iat: now, exp: now + 3600, picture: STAND_IN.picture, ...claims };
  const idToken = `${encode({ alg: 'RS256', kid: 'stand-in', typ: 'JWT' })}.${encode(body)}.${Buffer.from('stand-in-signature').toString('base64url')}`;
  return { access_token: STAND_IN.accessToken, refresh_token: STAND_IN.refreshToken, id_token: idToken, expires_in: 3600, token_type: 'Bearer', scope: 'openid email profile' };
}

async function bodyText(input, init) {
  if (init?.body !== undefined && init.body !== null) return String(init.body);
  if (typeof input === 'object' && typeof input.clone === 'function') return input.clone().text();
  return '';
}

// Replaces this process's `fetch`. Returns the list of outside addresses that were asked for.
export function installGoogleStandIn() {
  const asked = [];
  const local = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    if (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) return local(input, init);
    asked.push(url.origin + url.pathname);
    if (url.origin === 'https://oauth2.googleapis.com' && url.pathname === '/token') {
      const code = new URLSearchParams(await bodyText(input, init)).get('code') ?? '';
      return new Response(JSON.stringify(tokenReply(code)), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`The tests reach no outside service: ${url.origin}`);
  };
  return asked;
}
