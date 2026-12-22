import { test } from 'node:test';
import assert from 'node:assert/strict';
import { widthProblems, findBrowser, wrapperPage, readResult, WIDTHS } from '../scripts/check-widths.mjs';

test('pages are opened at a desktop width and at a phone width', () => {
  assert.deepEqual(WIDTHS, [1440, 390]);
});

test('a page that fits its width has no problem', () => {
  assert.deepEqual(widthProblems([{ page: 'a.html', width: 390, scrollWidth: 390, clientWidth: 390 }]), []);
});

test('a page wider than the screen is reported with both numbers', () => {
  const problems = widthProblems([{ page: 'a.html', width: 390, scrollWidth: 720, clientWidth: 390 }]);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /a\.html/);
  assert.match(problems[0], /390/);
  assert.match(problems[0], /720/);
});

test('one pixel of rounding is allowed', () => {
  assert.deepEqual(widthProblems([{ page: 'a.html', width: 390, scrollWidth: 391, clientWidth: 390 }]), []);
});

test('a page that could not be opened is reported', () => {
  const problems = widthProblems([{ page: 'a.html', width: 1440, error: 'did not load' }]);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /did not load/);
});

test('a page missing from the results is reported, so a silent skip cannot pass', () => {
  const problems = widthProblems([{ page: 'a.html', width: 1440, scrollWidth: 1440, clientWidth: 1440 }], ['a.html', 'b.html']);
  assert.equal(problems.length, 3);
  assert.ok(problems.some((p) => /b\.html/.test(p)));
});

test('the browser named in the settings is used first', () => {
  assert.equal(findBrowser({ CHROME_PATH: '/opt/chrome' }, 'linux', () => true), '/opt/chrome');
});

test('a browser is found in its usual place on each system', () => {
  assert.match(findBrowser({}, 'linux', (p) => p === '/usr/bin/google-chrome'), /google-chrome/);
  assert.match(findBrowser({ PROGRAMFILES: 'C:\\Program Files' }, 'win32', (p) => /chrome\.exe$/i.test(p)), /chrome\.exe$/i);
  assert.match(findBrowser({}, 'darwin', (p) => /Google Chrome$/.test(p)), /Google Chrome$/);
});

test('no browser gives no path', () => {
  assert.equal(findBrowser({}, 'linux', () => false), null);
});

test('the wrapper page names every page and width it will open', () => {
  const html = wrapperPage(['01_Design/index.html'], [1440, 390]);
  assert.match(html, /01_Design\/index\.html/);
  assert.match(html, /1440/);
  assert.match(html, /390/);
});

test('the result is read from between its markers', () => {
  const out = 'noise<pre id="widths">@@WIDTHS[{"page":"a.html","width":390,"scrollWidth":390,"clientWidth":390}]WIDTHS@@</pre>';
  assert.deepEqual(readResult(out), [{ page: 'a.html', width: 390, scrollWidth: 390, clientWidth: 390 }]);
  assert.equal(readResult('nothing here'), null);
});
