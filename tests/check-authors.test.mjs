// Tests for the author check: no commit leaves this computer carrying a personal email address.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authorProblems } from '../scripts/check-authors.mjs';

const PRIVATE = '12345+someone@users.noreply.github.com';
// The address GitHub itself commits with, when it merges.
const GITHUB = ['noreply', 'github.com'].join('@');
const commit = (author, committer = author, id = 'abc1234') => ({ id, author, committer });

test('a private GitHub address passes, as the setting and on a commit', () => {
  assert.deepEqual(authorProblems({ setting: PRIVATE, commits: [commit(PRIVATE)] }), []);
  assert.deepEqual(authorProblems({ setting: PRIVATE, commits: [commit(PRIVATE, GITHUB)] }), []);
});

test('a personal address in the git setting is a problem, and the address is never printed', () => {
  const problems = authorProblems({ setting: 'someone@mail.example', commits: [] });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /git config user\.email/);
  assert.doesNotMatch(problems[0], /someone/);
});

test('no git setting at all is a problem on a computer that commits, and not where nothing is committed', () => {
  assert.equal(authorProblems({ setting: '', commits: [] }).length, 1);
  assert.deepEqual(authorProblems({ setting: '', commits: [], commitsHere: false }), []);
});

test('a commit not yet published with a personal address is a problem, for its author or its committer', () => {
  const problems = authorProblems({ setting: PRIVATE, commits: [commit('someone@mail.example', PRIVATE, 'aaa1111'), commit(PRIVATE, 'someone@mail.example', 'bbb2222')] });
  assert.equal(problems.length, 2);
  assert.match(problems[0], /aaa1111/);
  assert.match(problems[0], /author/);
  assert.match(problems[1], /bbb2222/);
  assert.match(problems[1], /committer/);
  assert.doesNotMatch(problems.join(' '), /someone/);
});
