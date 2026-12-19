import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFile } from '../scripts/check-files.mjs';

// Samples are assembled from pieces so this file never holds a string the check would flag.
const awsKey = 'AK' + 'IA' + 'ABCDEFGHIJKLMNOP';
const keyHeader = '-----BEGIN ' + 'RSA PRIVATE KEY-----';
const ghToken = 'gh' + 'p_' + 'a'.repeat(36);
const userPath = 'C:' + '\\Users' + '\\someone\\file.txt';
const email = 'someone' + '@' + 'mail.test';

const kinds = (name, content, size) => checkFile(name, content, size).map((p) => p.kind);

test('an ordinary source file passes', () => {
  assert.deepEqual(kinds('src/app.ts', 'export const total = 1 + 2;\n'), []);
});

test('secret shapes are reported by kind', () => {
  assert.deepEqual(kinds('a.ts', 'const k = "' + awsKey + '";'), ['cloud access key']);
  assert.deepEqual(kinds('a.pem.txt', keyHeader), ['private key']);
  assert.deepEqual(kinds('a.ts', 'token ' + ghToken), ['GitHub token']);
  assert.deepEqual(kinds('a.ts', 'const pass' + 'word = ' + '"correct-horse-battery";'), ['hard-coded secret']);
});

test('a personal folder path and a real-looking email are reported', () => {
  assert.deepEqual(kinds('notes.md', 'Saved to ' + userPath), ['personal folder path']);
  assert.deepEqual(kinds('notes.md', 'Write to ' + email), ['email address']);
});

test('placeholder and no-reply addresses are allowed', () => {
  assert.deepEqual(kinds('notes.md', 'june@alder.example and 1+name@users.noreply.github.com and noreply@anthropic.com'), []);
});

test('data, archive and settings files are refused by name', () => {
  for (const name of ['data/records.db', 'export.xlsx', 'rows.csv', 'statement.pdf', 'backup.zip', '.env', '.env.local', 'server.log']) {
    assert.deepEqual(kinds(name, ''), ['file type not allowed'], name);
  }
  assert.deepEqual(kinds('.env.example', 'API_URL=\n'), []);
});

test('a file over 1 MB is refused', () => {
  assert.deepEqual(kinds('big.json', '{}', 1024 * 1024 + 1), ['file over 1 MB']);
  assert.deepEqual(kinds('ok.json', '{}', 1024 * 1024), []);
});

test('a report never repeats the value it found', () => {
  const found = checkFile('a.ts', 'const k = "' + awsKey + '";');
  assert.equal(JSON.stringify(found).includes(awsKey), false);
  assert.equal(found[0].line, 1);
});
