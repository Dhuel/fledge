import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statusTable, applyStatus, readStatus } from '../scripts/readme-status.mjs';

const stages = [
  { id: '01_Design', name: 'Design', steps: [{ id: 'mockup-agreed', label: 'Mockup agreed' }, { id: 'owner-approved', label: 'Owner approves' }] },
  { id: '02_Specification', name: 'Specification', steps: [{ id: 'requirements-written', label: 'Requirements written' }] },
];
const features = [
  { id: 'sign-in', title: 'Sign-in screens', stage: '01_Design',
    steps: { '01_Design': { 'mockup-agreed': { done: '2026-12-19' }, 'owner-approved': { done: '2026-12-21' } } } },
  { id: 'home', title: 'Home', stage: '01_Design',
    steps: { '01_Design': { 'mockup-agreed': { notNeeded: 'No screen' } } } },
  { id: 'colors', title: 'Colors | brand', stage: '02_Specification', steps: {} },
];
const readme = '# Fledge\n\n## Status\n\n<!-- status:start -->\nold\n<!-- status:end -->\n\nMore text.\n';

test('the status table has one row per feature, in the order of the records', () => {
  const rows = statusTable(stages, features).split('\n').slice(2);
  assert.equal(rows.length, 3);
  assert.match(rows[0], /^\| Sign-in screens \|/);
  assert.match(rows[2], /^\| Colors/);
});

test('a feature with every step complete says so, and names its stage', () => {
  assert.match(statusTable(stages, features), /\| Sign-in screens \| Design \| All 2 steps complete \|/);
});

test('a feature with open steps shows how many are complete, counting steps marked not needed', () => {
  assert.match(statusTable(stages, features), /\| Home \| Design \| 1 of 2 steps complete \|/);
});

test('a feature that has moved on shows its new stage', () => {
  assert.match(statusTable(stages, features), /\| Specification \| 0 of 1 steps complete \|/);
});

test('a bar in a title cannot break the table', () => {
  assert.match(statusTable(stages, features), /Colors \\\| brand/);
});

test('applying the table replaces only the text between the markers', () => {
  const out = applyStatus(readme, 'NEW');
  assert.equal(out, '# Fledge\n\n## Status\n\n<!-- status:start -->\nNEW\n<!-- status:end -->\n\nMore text.\n');
  assert.equal(readStatus(out), 'NEW');
});

test('a README without the markers is refused', () => {
  assert.throws(() => applyStatus('# Fledge\n', 'NEW'), /status:start/);
  assert.equal(readStatus('# Fledge\n'), null);
});

test('the same records always produce the same table', () => {
  assert.equal(statusTable(stages, features), statusTable(stages, features));
});
