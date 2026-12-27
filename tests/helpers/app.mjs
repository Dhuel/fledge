// Starts the built app for a test, on this computer, with a throwaway database and the stand-in for Google.
// Run `npm run build` first. Every value the app needs is made fresh for the run and never written down.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { startDatabase } from './database.mjs';
import { codeFor } from './google-stand-in.mjs';

const NEXT = 'node_modules/next/dist/bin/next';

function freePort() {
  return new Promise((done, fail) => {
    const probe = createServer();
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => done(port)); });
  });
}

// The words a person sees: no scripts, styles or drawings, and no tags.
export function visibleText(page) {
  return page
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|template|title)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

const plain = (text) => text.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// The form on a page that holds the named field: where it sends, and every field it would send.
// A box to tick is listed apart, in `boxes`. A browser sends it only when it is ticked, and never when it is switched off.
export function formWith(html, fieldName) {
  for (const [, attributes, inner] of html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/g)) {
    const inputs = [...inner.matchAll(/<input\b[^>]*>/g)]
      .map(([tag]) => ({ name: tag.match(/\bname="([^"]*)"/)?.[1], value: tag.match(/\bvalue="([^"]*)"/)?.[1] ?? '', box: /\btype="checkbox"/.test(tag), ticked: /\schecked\b/.test(tag), off: /\sdisabled\b/.test(tag) }))
      .filter((input) => input.name !== undefined)
      .map((input) => ({ ...input, name: plain(input.name), value: plain(input.value) }));
    // A list to pick from sends the option that is picked, or its first option when none is.
    const lists = [...inner.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)].map(([, select, options]) => {
      const all = [...options.matchAll(/<option\b([^>]*)>/g)].map(([, option]) => ({ value: plain(option.match(/\bvalue="([^"]*)"/)?.[1] ?? ''), picked: /\sselected\b/.test(option) }));
      return [plain(select.match(/\bname="([^"]*)"/)?.[1] ?? ''), (all.find((option) => option.picked) ?? all[0])?.value ?? ''];
    });
    const fields = [...inputs.filter((input) => !input.box && !input.off).map((input) => [input.name, input.value]), ...lists];
    const boxes = inputs.filter((input) => input.box);
    if (![...fields, ...boxes.map((box) => [box.name])].some(([name]) => name === fieldName)) continue;
    return { action: plain(attributes.match(/\baction="([^"]*)"/)?.[1] ?? ''), fields, boxes };
  }
  return null;
}

// One visitor: a browser's memory of its cookies, and nothing else.
class Visitor {
  constructor(origin) { this.origin = origin; this.cookies = new Map(); }

  cookieHeader() { return [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '); }

  hasSession() { return [...this.cookies.keys()].some((name) => name.includes('session_token')); }

  keep(reply) {
    for (const line of reply.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split(';').map((part) => part.trim());
      const at = pair.indexOf('=');
      const name = pair.slice(0, at);
      const value = pair.slice(at + 1);
      const gone = value === '' || attributes.some((a) => /^max-age=0$/i.test(a) || /^expires=Thu, 01 Jan 1970/i.test(a));
      if (gone) this.cookies.delete(name); else this.cookies.set(name, value);
    }
  }

  // One request, with no redirect followed. The browser details sent here must never be stored (R28).
  async request(path, init = {}) {
    const headers = { 'user-agent': 'StandInBrowser/1.0', 'x-forwarded-for': '203.0.113.7', ...(init.headers ?? {}) };
    if (this.cookies.size) headers.cookie = this.cookieHeader();
    const reply = await fetch(new URL(path, this.origin), { ...init, headers, redirect: 'manual' });
    this.keep(reply);
    return reply;
  }

  // Opens a page and follows redirects that stay inside the app. Returns where it ended and what it showed.
  async open(path) {
    let at = path;
    for (let hop = 0; hop < 10; hop += 1) {
      const reply = await this.request(at);
      const next = reply.headers.get('location');
      if (reply.status >= 300 && reply.status < 400 && next) {
        const target = new URL(next, this.origin);
        if (target.origin !== this.origin) return { status: reply.status, path: at, outside: target, html: '', text: '' };
        at = target.pathname + target.search;
        continue;
      }
      const html = await reply.text();
      return { status: reply.status, path: new URL(at, this.origin).pathname, html, text: visibleText(html), setCookie: reply.headers.getSetCookie() };
    }
    throw new Error(`Too many redirects from ${path}`);
  }

  // Sends a form, as pressing its button would.
  post(path, fields = {}) {
    return this.request(path, { method: 'POST', headers: { origin: this.origin, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields).toString() });
  }

  // Fills in the form on a page and presses its button, as a browser with page scripts off would.
  // `typed` is what the person typed, by field name. `origin` is the site the request says it came from, or null for none.
  // `extra` is a field the form does not have, as a person who edits the page could add. The pressed button is sent this way.
  // A box is ticked by listing its value under its name, such as `{ saving: [id] }`. With no list, the page's own ticks are sent.
  async submit(page, typed, { origin = this.origin, extra = {} } = {}) {
    const form = formWith(page.html, Object.keys(typed)[0]);
    if (!form) throw new Error(`The page at ${page.path} has no form with that field.`);
    const body = new FormData();
    for (const [name, value] of form.fields) body.append(name, name in typed ? typed[name] : value);
    for (const box of form.boxes) {
      const ticked = Array.isArray(typed[box.name]) ? typed[box.name].includes(box.value) : box.ticked;
      if (ticked && !box.off) body.append(box.name, box.value);
    }
    for (const [name, value] of Object.entries(extra)) body.append(name, value);
    const reply = await this.request(form.action || page.path, { method: 'POST', headers: origin === null ? {} : { origin }, body });
    const next = reply.headers.get('location');
    if (reply.status >= 300 && reply.status < 400 && next) {
      const target = new URL(next, this.origin);
      return { sent: reply.status, ...(await this.open(target.pathname + target.search)) };
    }
    const html = await reply.text();
    return { sent: reply.status, status: reply.status, path: page.path, html, text: visibleText(html) };
  }

  // Presses the sign-in button and returns the address Google would be asked to open.
  async pressSignIn(fields = {}) {
    const reply = await this.post('/sign-in/google', fields);
    const location = reply.headers.get('location');
    return { status: reply.status, google: location ? new URL(location, this.origin) : null };
  }

  // A whole sign-in: the button, then the stand-in's answer, then the page the person lands on.
  async signIn(claims, fields = {}) {
    const { google } = await this.pressSignIn(fields);
    if (!google) throw new Error('Pressing the sign-in button did not lead to Google.');
    const back = `/api/auth/callback/google?code=${codeFor(claims)}&state=${encodeURIComponent(google.searchParams.get('state') ?? '')}`;
    return { google, landed: await this.open(back) };
  }
}

export async function startApp() {
  if (!existsSync(NEXT) || !existsSync('.next/BUILD_ID')) throw new Error('The app is not built. Run: npm ci && npm run build');
  const db = await startDatabase();
  const port = await freePort();
  const origin = `http://127.0.0.1:${port}`;
  // What the hosting provider would send with each scheduled request. Made fresh for the run.
  const jobWord = randomBytes(24).toString('hex');
  const env = {
    ...process.env,
    CRON_SECRET: jobWord,
    DATABASE_URL: db.appUrl,
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
    GOOGLE_CLIENT_ID: 'stand-in-client',
    GOOGLE_CLIENT_SECRET: randomBytes(16).toString('hex'),
    NODE_OPTIONS: `--import ${pathToFileURL(resolve('tests/helpers/google-stand-in-preload.mjs')).href}`,
    NEXT_TELEMETRY_DISABLED: '1',
  };
  const server = spawn(process.execPath, [NEXT, 'start', '-H', '127.0.0.1', '-p', String(port)], { env, stdio: 'ignore' });
  const stop = async () => { server.kill(); await db.stop(); };
  try {
    let up = false;
    for (let i = 0; i < 120 && !up; i += 1) {
      try { up = (await fetch(origin + '/sign-in', { redirect: 'manual' })).status < 500; } catch { /* the app is still starting */ }
      if (!up) await new Promise((done) => setTimeout(done, 250));
    }
    if (!up) throw new Error('The built app did not answer. Run: npm run build');
  } catch (error) {
    await stop();
    throw error;
  }
  const rows = async (sql, params) => (await db.owner.query(sql, params)).rows;
  // Runs one of the owner's commands as the database owner, the way the owner would.
  const asOwner = async (work) => {
    const client = await db.owner.connect();
    try { return await work(client, await import('../../scripts/invitations.mjs')); } finally { client.release(); }
  };
  return {
    db, origin, stop, rows, asOwner,
    // Calls the daily job. With no argument it sends what the hosting provider would send.
    runDailyJob: (authorization = `Bearer ${jobWord}`) => fetch(origin + '/api/jobs/remove-old-refusals', { headers: authorization === null ? {} : { authorization } }),
    visitor: () => new Visitor(origin),
    invite: (email, household = { new: true }) => asOwner((client, commands) => commands.addInvitation(client, { email, household })),
    uninvite: (email) => asOwner((client, commands) => commands.removeInvitation(client, email)),
  };
}
