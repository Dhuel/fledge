// The home page, as the built app serves it. Run `npm run build` first, then `npm run test:app`.
// The test starts the built app on this computer, asks for the page and reads what a person would see.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { checkText } from '../../scripts/check-text.mjs';

const HUB = 'https://dhuel.github.io/fledge/01_Design/';
const NEXT = 'node_modules/next/dist/bin/next';

let server = null;
let html = '';
let failure = null;

function freePort() {
  return new Promise((done, fail) => {
    const probe = createServer();
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => done(port)); });
  });
}

async function fetchPage(url, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const reply = await fetch(url);
      if (reply.ok) return await reply.text();
    } catch { /* the app is still starting */ }
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error('The built app did not answer. Run: npm run build');
}

before(async () => {
  try {
    if (!existsSync(NEXT) || !existsSync('.next/BUILD_ID')) throw new Error('The app is not built. Run: npm ci && npm run build');
    const port = await freePort();
    server = spawn(process.execPath, [NEXT, 'start', '-H', '127.0.0.1', '-p', String(port)], { stdio: 'ignore' });
    html = await fetchPage(`http://127.0.0.1:${port}/`);
  } catch (error) {
    failure = error;
  }
});

after(() => { if (server) server.kill(); });

// The words a person sees: no scripts, styles or drawings, and no tags.
function visibleText(page) {
  return page
    .replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

const page = () => { if (failure) throw failure; return html; };

test('the home page has one heading, and it names Fledge', { todo: 'the app is not written yet' }, () => {
  const headings = page().match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
  assert.equal(headings.length, 1);
  assert.match(visibleText(headings[0]), /Fledge/);
});

test('the home page says sign-in is not open yet', { todo: 'the app is not written yet' }, () => {
  assert.match(visibleText(page()), /not open for sign-in yet/i);
});

test('the home page makes no claim that sign-in works', { todo: 'the app is not written yet' }, () => {
  const text = visibleText(page());
  assert.doesNotMatch(text, /sign in with|continue with google|log in|sign up|create (an |your )?account|get started/i);
  assert.doesNotMatch(page(), /<(form|input|button)\b/i);
  const links = [...page().matchAll(/<a\b[^>]*href="([^"]*)"/gi)].map((m) => m[1]);
  for (const href of links) assert.doesNotMatch(href, /sign-?in|log-?in|auth|accounts\.google/i);
});

test('the home page is not a dead end: it links to the public design hub', { todo: 'the app is not written yet' }, () => {
  assert.ok(page().includes(`href="${HUB}"`));
});

test('the home page shows no figures', { todo: 'the app is not written yet' }, () => {
  assert.doesNotMatch(visibleText(page()), /[$€£]|\d/);
});

test('the home page is in English and names itself in the browser tab', { todo: 'the app is not written yet' }, () => {
  assert.match(page(), /<html[^>]*\blang="en"/);
  assert.match(page(), /<title>[^<]*Fledge[^<]*<\/title>/);
  assert.match(page(), /<meta name="viewport" content="[^"]*width=device-width/);
});

test('the wording of the home page passes the wording check', { todo: 'the app is not written yet' }, () => {
  assert.deepEqual(checkText('home.html', page()), []);
});
