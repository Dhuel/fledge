import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSprints, sprintEnd } from '../scripts/sprints.mjs';
import { renderProcessPage } from '../scripts/build-process-page.mjs';

const features = [{ id: 'colors', title: 'Colors', stage: '01_Design' }];
const stages = [{ id: '01_Design', name: 'Design', steps: [{ id: 'mockup-agreed', label: 'Mockup agreed' }] }];
const sprint = (over = {}) => ({
  id: '000', name: 'Foundations', start: '2026-12-19', end: '2027-01-01', status: 'planning', goal: 'Set up',
  items: [{ title: 'Choose the colors', feature: 'colors' }], steps: {}, ...over,
});
const data = (sprints) => ({ lengthDays: 14, steps: [{ id: 'plan-agreed', label: 'Owner agrees the plan' }], sprints });

test('a sprint ends 13 days after it starts', () => {
  assert.equal(sprintEnd('2026-12-19', 14), '2027-01-01');
});

test('a well-formed sprint list has no problems', () => {
  const next = sprint({ id: '001', start: '2027-01-02', end: '2027-01-15' });
  assert.deepEqual(checkSprints(data([sprint(), next]), features), []);
});

test('the first sprint must be 000 and numbers must not skip', () => {
  assert.match(checkSprints(data([sprint({ id: '001' })]), features).join(' '), /expected 000/);
});

test('a sprint of the wrong length is refused', () => {
  assert.match(checkSprints(data([sprint({ end: '2027-01-05' })]), features).join(' '), /must end 2027-01-01/);
});

test('a gap between sprints is refused', () => {
  const late = sprint({ id: '001', start: '2027-01-04', end: '2027-01-17' });
  assert.match(checkSprints(data([sprint(), late]), features).join(' '), /must start 2027-01-02/);
});

test('an item cannot name a feature that does not exist', () => {
  const bad = sprint({ items: [{ title: 'X', feature: 'nope' }] });
  assert.match(checkSprints(data([bad]), features).join(' '), /unknown feature nope/);
});

test('a sprint cannot be active before its plan is agreed', () => {
  assert.match(checkSprints(data([sprint({ status: 'active' })]), features).join(' '), /plan is not agreed/);
});

test('the process page shows the sprint, its dates and its items', () => {
  const page = renderProcessPage(stages, features, data([sprint()]));
  for (const text of ['Sprint 000', 'Foundations', 'December 19, 2026', 'January 1, 2027', 'Choose the colors', 'Open: Owner agrees the plan']) {
    assert.ok(page.includes(text), text);
  }
});

test('an item marked done shows as done on the process page', () => {
  const done = sprint({ items: [{ title: 'Choose the name', done: '2026-12-19' }, { title: 'Choose the colors' }] });
  const page = renderProcessPage(stages, features, data([done]));
  assert.match(page, /Done 2026-12-19: Choose the name/);
  assert.match(page, /Open: Choose the colors/);
  assert.match(page, /1 of 2 items done/);
});

test('a sprint with a written record links to it', () => {
  const page = renderProcessPage(stages, features, data([sprint({ record: 'sprint-000.md' })]));
  assert.ok(page.includes('href="https://github.com/Dhuel/fledge/blob/main/00_Process/sprint-000.md"'));
});

test('a feature card names the sprint it is planned in, or says it has none', () => {
  const more = [...features, { id: 'home', title: 'Home', stage: '01_Design' }];
  const page = renderProcessPage(stages, more, data([sprint()]));
  assert.match(page, /Sprint 000, planning/);
  assert.match(page, /Not in a sprint yet/);
});

test('a closed sprint may end early, and the next starts the day after', () => {
  const early = sprint({ status: 'closed', end: '2026-12-21', steps: { 'plan-agreed': { done: '2026-12-19' } } });
  const next = sprint({ id: '001', start: '2026-12-22', end: '2027-01-04' });
  assert.deepEqual(checkSprints(data([early, next]), features), []);
});

test('a sprint that is not closed cannot be shorter than the full length', () => {
  assert.match(checkSprints(data([sprint({ end: '2026-12-21' })]), features).join(' '), /must end 2027-01-01/);
});

test('no sprint may run longer than the full length', () => {
  const long = sprint({ status: 'closed', end: '2027-01-05', steps: { 'plan-agreed': { done: '2026-12-19' } } });
  assert.match(checkSprints(data([long]), features).join(' '), /cannot end after 2027-01-01/);
});

test('the record link says plan for an open sprint and review for a closed one', () => {
  const open = renderProcessPage(stages, features, data([sprint({ record: 'sprint-000.md' })]));
  assert.match(open, /Read the sprint plan/);
  const closed = sprint({ record: 'sprint-000.md', status: 'closed', steps: { 'plan-agreed': { done: '2026-12-19' } } });
  assert.match(renderProcessPage(stages, features, data([closed])), /Read the sprint review and lessons/);
});
