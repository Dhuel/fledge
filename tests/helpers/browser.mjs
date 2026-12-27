// A real browser for the tests that need one: a key pressed, a pointer resting on a button, a page with scripts off.
// It starts Chrome, Chromium or Edge on this computer with no window, and talks to it over its own debugging channel.
// No package is added for this. Nothing is sent anywhere but this computer.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findBrowser } from '../../scripts/check-widths.mjs';

// What the browser is told for each key a test presses.
const KEYS = {
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
  Space: { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' },
};

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

function startProgram(path, dir) {
  const args = ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'];
  const program = spawn(path, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = new Promise((done, fail) => {
    let said = '';
    const timer = setTimeout(() => fail(new Error('The browser did not start in 30 seconds.')), 30000);
    program.stderr.on('data', (chunk) => {
      said = (said + chunk).slice(-4000);
      const found = said.match(/DevTools listening on (ws:\/\/\S+)/);
      if (found) { clearTimeout(timer); done(found[1]); }
    });
    program.once('error', (error) => { clearTimeout(timer); fail(error); });
    program.once('exit', (code) => { clearTimeout(timer); fail(new Error(`The browser ended before it was ready (code ${code}).`)); });
  });
  return { program, address };
}

// Starts the browser. `page()` opens a tab, and `close()` ends the browser and removes its temporary folder.
export async function openBrowser() {
  const path = findBrowser(process.env, process.platform);
  if (!path) throw new Error('No Chrome, Chromium or Edge was found. Install one, or set CHROME_PATH.');
  const dir = mkdtempSync(join(tmpdir(), 'fledge-test-browser-'));
  const { program, address } = startProgram(path, dir);
  // The browser is asked to close, which lets its own helper programs end and let go of the folder.
  // It is ended outright only if it has not gone in five seconds. Then its temporary folder is removed.
  let ask = null;
  const ended = new Promise((done) => program.once('exit', done));
  const close = async () => {
    if (ask) await Promise.race([ask('Browser.close').catch(() => {}), pause(2000)]);
    await Promise.race([ended, pause(5000)]);
    try { program.kill(); } catch { /* already ended */ }
    try { program.stderr.destroy(); } catch { /* already closed */ }
    await pause(300);
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); } catch { /* the folder is temporary, and the system clears it */ }
  };
  let socket = null;
  try {
    socket = new WebSocket(await address);
    await new Promise((done, fail) => {
      socket.addEventListener('open', done, { once: true });
      socket.addEventListener('error', () => fail(new Error('The browser did not accept a connection.')), { once: true });
    });
  } catch (error) {
    await close();
    throw error;
  }
  let last = 0;
  const waiting = new Map();
  const watchers = new Set();
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    const asked = waiting.get(message.id);
    if (asked) {
      waiting.delete(message.id);
      if (message.error) asked.fail(new Error(message.error.message)); else asked.done(message.result);
    } else for (const watcher of watchers) watcher(message);
  });
  const send = (method, params = {}, sessionId = undefined) => new Promise((done, fail) => {
    last += 1;
    waiting.set(last, { done, fail });
    socket.send(JSON.stringify({ id: last, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  ask = send;
  // Resolves the next time the browser reports the named event for one tab.
  const once = (method, sessionId, limit = 20000) => new Promise((done, fail) => {
    const timer = setTimeout(() => { watchers.delete(watcher); fail(new Error(`The browser did not report ${method} in ${limit / 1000} seconds.`)); }, limit);
    function watcher(message) {
      if (message.method !== method || message.sessionId !== sessionId) return;
      clearTimeout(timer);
      watchers.delete(watcher);
      done(message.params);
    }
    watchers.add(watcher);
  });

  async function page() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    await call('Page.enable');
    await call('Runtime.enable');
    await call('Network.enable');
    await call('Emulation.setFocusEmulationEnabled', { enabled: true });
    const tab = {
      // The screen's size, in pixels. The scroll bars are hidden, so the page is as wide as the screen.
      size: (width, height = 900) => call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }),
      // Signs the tab in as a visitor of the test, by handing it that visitor's cookies.
      // The tab leaves the page it was on first. A late reply for that page would otherwise hand the tab
      // the earlier visitor's cookie again, after the new one was set.
      async signInAs(visitor) {
        await tab.open('about:blank');
        await call('Network.clearBrowserCookies');
        for (const [name, value] of visitor.cookies) await call('Network.setCookie', { name, value, url: visitor.origin, httpOnly: true });
      },
      scripts: (on) => call('Emulation.setScriptExecutionDisabled', { value: !on }),
      async open(url) {
        const loaded = once('Page.loadEventFired', sessionId);
        await call('Page.navigate', { url });
        await loaded;
      },
      // Runs an expression in the page and returns its value.
      async read(expression) {
        const { result, exceptionDetails } = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
        if (exceptionDetails) throw new Error(`The page could not answer: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
        return result.value;
      },
      // Waits until an expression is true in the page.
      async until(expression, what, limit = 15000) {
        const end = Date.now() + limit;
        for (;;) {
          let value = false;
          try { value = await tab.read(expression); } catch { /* the page is between two addresses */ }
          if (value) return value;
          if (Date.now() > end) throw new Error(`Waited ${limit / 1000} seconds for ${what}.`);
          await pause(50);
        }
      },
      async press(name) {
        const key = KEYS[name];
        await call('Input.dispatchKeyEvent', { type: key.text ? 'keyDown' : 'rawKeyDown', ...key, nativeVirtualKeyCode: key.windowsVirtualKeyCode });
        await call('Input.dispatchKeyEvent', { type: 'keyUp', key: key.key, code: key.code, windowsVirtualKeyCode: key.windowsVirtualKeyCode, nativeVirtualKeyCode: key.windowsVirtualKeyCode });
        await pause(60);
      },
      type: (text) => call('Input.insertText', { text }),
      // The middle of the first element on screen that matches.
      async middleOf(selector) {
        const at = await tab.read(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.checkVisibility()); if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
        if (!at) throw new Error(`Nothing on screen matches ${selector}.`);
        return at;
      },
      // Rests the pointer on an element, as a mouse would.
      async hover(selector) {
        const { x, y } = await tab.middleOf(selector);
        await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, pointerType: 'mouse' });
        await pause(60);
      },
      async moveAway() {
        await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1, pointerType: 'mouse' });
        await pause(60);
      },
      async click(selector) {
        const { x, y } = await tab.middleOf(selector);
        await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, pointerType: 'mouse' });
        await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1, pointerType: 'mouse' });
        await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1, pointerType: 'mouse' });
        await pause(60);
      },
      // Saves a picture of the screen, or of one rectangle of it. No test keeps one. The gallery capture does.
      async picture(file, clip = null) {
        const { data } = await call('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
        writeFileSync(file, Buffer.from(data, 'base64'));
      },
    };
    return tab;
  }

  return { page, close: async () => { await close(); try { socket.close(); } catch { /* already closed */ } } };
}
