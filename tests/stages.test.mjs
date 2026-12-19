import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFeatures, blockers, advance, markDone } from '../scripts/stages.mjs';

const stages = [
  { id: '01_Design', name: 'Design', steps: [{ id: 'mockup-agreed', label: 'Mockup agreed' }, { id: 'access-defined', label: 'Access defined' }] },
  { id: '02_Specification', name: 'Specification', steps: [{ id: 'requirements-written', label: 'Requirements written' }] },
];
const feature = (stage, steps) => ({ id: 'thing', title: 'Thing', stage, steps });
const done = { done: '2026-12-19' };

test('a feature with open steps is blocked, and each open step is named', () => {
  const f = feature('01_Design', { '01_Design': { 'mockup-agreed': done } });
  assert.deepEqual(blockers(stages, f), ['Access defined']);
});

test('a step counts as complete when done or marked not needed with a reason', () => {
  const f = feature('01_Design', { '01_Design': { 'mockup-agreed': done, 'access-defined': { notNeeded: 'Nothing to protect' } } });
  assert.deepEqual(blockers(stages, f), []);
});

test('advance refuses while a step is open and changes nothing', () => {
  const f = feature('01_Design', { '01_Design': { 'mockup-agreed': done } });
  assert.throws(() => advance(stages, f), /Thing cannot leave Design: Access defined/);
  assert.equal(f.stage, '01_Design');
});

test('advance moves to the next stage once every step is complete', () => {
  const f = feature('01_Design', { '01_Design': { 'mockup-agreed': done, 'access-defined': done } });
  advance(stages, f);
  assert.equal(f.stage, '02_Specification');
});

test('advance refuses at the last stage', () => {
  const f = feature('02_Specification', { '01_Design': { 'mockup-agreed': done, 'access-defined': done }, '02_Specification': { 'requirements-written': done } });
  assert.throws(() => advance(stages, f), /already in the last stage/);
});

test('markDone records the date and keeps the note', () => {
  const f = feature('01_Design', { '01_Design': { 'mockup-agreed': { note: 'Draft' } } });
  markDone(stages, f, 'mockup-agreed', '2026-12-20', 'Agreed');
  assert.deepEqual(f.steps['01_Design']['mockup-agreed'], { done: '2026-12-20', note: 'Agreed' });
  assert.throws(() => markDone(stages, f, 'no-such-step', '2026-12-20'), /no step "no-such-step" in Design/);
});

test('the check catches a feature placed in a stage it has not earned', () => {
  const f = feature('02_Specification', { '01_Design': { 'mockup-agreed': done } });
  assert.deepEqual(checkFeatures(stages, [f]), ['thing: in Specification but Design is not complete: Access defined']);
});

test('the check catches bad records', () => {
  const bad = [
    feature('09_Nowhere', {}),
    { ...feature('01_Design', { '01_Design': { 'made-up-step': done } }), id: 'b' },
    { ...feature('01_Design', { '01_Design': { 'mockup-agreed': { done: 'yesterday' } } }), id: 'c' },
    { ...feature('01_Design', { '01_Design': { 'mockup-agreed': { notNeeded: '' } } }), id: 'd' },
    { ...feature('01_Design', { '02_Specification': { 'requirements-written': done } }), id: 'e' },
  ];
  assert.deepEqual(checkFeatures(stages, bad), [
    'thing: unknown stage "09_Nowhere"',
    'b: unknown step "made-up-step" in Design',
    'c: step "mockup-agreed" needs a date like 2026-12-19',
    'd: step "mockup-agreed" is marked not needed without a reason',
    'e: step "requirements-written" is marked in Specification before the feature reached it',
  ]);
});

test('a sound set of records passes', () => {
  const f = feature('01_Design', { '01_Design': { 'mockup-agreed': done } });
  assert.deepEqual(checkFeatures(stages, [f]), []);
});

const full = { '01_Design': { 'mockup-agreed': done, 'access-defined': done } };
const first = () => ({ id: 'first', title: 'First', stage: '01_Design', steps: structuredClone(full) });
const second = () => ({ id: 'second', title: 'Second', stage: '01_Design', after: 'first', steps: structuredClone(full) });

test('a feature cannot move on before the feature it follows', () => {
  const a = first();
  const b = second();
  assert.throws(() => advance(stages, b, [a, b]), /Second cannot leave Design before First does/);
  assert.equal(b.stage, '01_Design');
});

test('once the earlier feature has moved on, the later one may follow', () => {
  const a = first();
  const b = second();
  advance(stages, a, [a, b]);
  advance(stages, b, [a, b]);
  assert.equal(b.stage, '02_Specification');
});

test('the check catches a feature placed ahead of the one it follows', () => {
  const a = first();
  const b = { ...second(), stage: '02_Specification' };
  assert.deepEqual(checkFeatures(stages, [a, b]), ['second: is in Specification, ahead of "first", which it follows']);
});

test('the check catches a feature that follows one that does not exist', () => {
  const b = { ...second(), after: 'ghost' };
  assert.deepEqual(checkFeatures(stages, [b]), ['second: follows "ghost", which is not a feature']);
});
