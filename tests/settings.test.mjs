// The settings a running copy needs sit in one short list: docs/SETTINGS.md.
// .env.example carries the same names with no values, and files that hold values are never committed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const TODO = { todo: 'the settings list is not written yet' };
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const exampleLines = () => read('.env.example').split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#'));
const listedNames = () => [...read('docs/SETTINGS.md').matchAll(/`([A-Z][A-Z0-9_]{2,})`/g)].map((m) => m[1]);

function ignored(file) {
  try { execFileSync('git', ['check-ignore', '-q', file]); return true; } catch { return false; }
}

test('.env.example holds names only, with no values', TODO, () => {
  assert.ok(exampleLines().length > 0);
  for (const line of exampleLines()) assert.match(line, /^[A-Z][A-Z0-9_]*=$/);
});

test('the settings list and .env.example name the same settings', TODO, () => {
  const example = exampleLines().map((line) => line.split('=')[0]).sort();
  assert.deepEqual([...new Set(listedNames())].sort(), example);
});

test('the settings list says that no setting is needed yet', TODO, () => {
  assert.match(read('docs/SETTINGS.md'), /needs no settings/i);
});

test('files that hold settings are ignored by git, and the example is not', () => {
  for (const file of ['.env', '.env.local', '.env.production', '.env.development.local']) assert.ok(ignored(file), file);
  assert.equal(ignored('.env.example'), false);
});
