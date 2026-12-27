// Tests for the gallery check: how a built screen is compared with its drawing, and what makes the gallery out of date.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareBlocks, drawingFragment, galleryProblems, hashText } from '../scripts/check-gallery.mjs';

const block = (kind, text) => ({ kind, text });

test('a built screen with the same words as its drawing has every row marked the same', () => {
  const drawing = [block('Text', 'Sign in'), block('Text', 'Sign in with Google')];
  const built = [block('Heading', 'Sign in'), block('Button', 'Sign in with Google')];
  const rows = compareBlocks(drawing, built);
  assert.deepEqual(rows.map((r) => r.status), ['same', 'same']);
  assert.deepEqual(rows.map((r) => r.kind), ['Heading', 'Button'], 'the kind comes from the built screen');
});

test('a dashed box in the drawing is filled with the sample value, and the row says so', () => {
  const rows = compareBlocks([block('Text', 'Signed in as name from Google')], [block('Text', 'Signed in as Test Person')], { 'name from Google': 'Test Person' });
  assert.equal(rows[0].status, 'same');
  assert.equal(rows[0].sample, true);
  assert.equal(rows[0].text, 'Signed in as Test Person');
});

test('words that only the drawing has are missing, and words that only the build has are extra', () => {
  const rows = compareBlocks([block('Text', 'Continue'), block('Text', 'Not you? Sign out')], [block('Button', 'Continue'), block('Link', 'Help')]);
  assert.deepEqual(rows.map((r) => [r.text, r.status]), [['Continue', 'same'], ['Not you? Sign out', 'missing'], ['Help', 'extra']]);
});

test('spacing and the way a line is split do not make a difference', () => {
  const rows = compareBlocks([block('Text', 'Use the Google account'), block('Text', 'your invitation named.')], [block('Text', 'Use the Google account your  invitation named.')]);
  assert.deepEqual(rows.map((r) => r.status), ['same', 'same']);
});

test('a drawing is found on its design page by name, up to its caption', () => {
  const page = '<div class="d-frame" data-screen="Sign in" inert><h1>Sign in</h1></div><figcaption>The sign-in screen.</figcaption><div data-screen="Other">x</div>';
  assert.equal(drawingFragment(page, 'Sign in'), '<h1>Sign in</h1></div>');
  assert.equal(drawingFragment(page, 'Nothing'), null);
});

const state = (over = {}) => ({
  id: 'sign-in', name: 'Sign in', drawingHash: hashText('<h1>Sign in</h1>'),
  pictures: { drawing: 'sign-in.drawing.png', 1440: 'sign-in.1440.png', 390: 'sign-in.390.png' },
  fits: { 1440: true, 390: true },
  rows: [{ kind: 'Heading', text: 'Sign in', status: 'same' }],
  ...over,
});
const gallery = (states, over = {}) => ({ appHash: 'app-1', features: [{ id: 'sign-in', states }], ...over });
const facts = (over = {}) => ({
  features: [{ id: 'sign-in', title: 'Sign-in screens', stage: '04_Review' }, { id: 'colors', title: 'Colors', stage: '01_Design' }],
  appHash: 'app-1',
  drawingHashes: { 'sign-in': { 'Sign in': hashText('<h1>Sign in</h1>') } },
  files: new Set(['sign-in.drawing.png', 'sign-in.1440.png', 'sign-in.390.png']),
  calls: {},
  ...over,
});

test('a gallery whose pictures are current has no problems', () => {
  assert.deepEqual(galleryProblems(gallery([state()]), facts()), []);
});

test('a built feature with no comparison is a problem, and a feature not built yet is not', () => {
  const problems = galleryProblems(gallery([]), facts());
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Sign-in screens/);
});

test('a drawing with no comparison is a problem', () => {
  const problems = galleryProblems(gallery([state()]), facts({ drawingHashes: { 'sign-in': { 'Sign in': hashText('<h1>Sign in</h1>'), Welcome: 'w' } } }));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /Welcome/);
});

test('pictures older than the app, or than the drawing, are a problem', () => {
  assert.match(galleryProblems(gallery([state()]), facts({ appHash: 'app-2' }))[0], /app has changed/);
  assert.match(galleryProblems(gallery([state({ drawingHash: 'old' })]), facts())[0], /drawing has changed/);
});

test('a missing picture is a problem', () => {
  const problems = galleryProblems(gallery([state()]), facts({ files: new Set(['sign-in.drawing.png', 'sign-in.1440.png']) }));
  assert.match(problems[0], /sign-in\.390\.png/);
});

test('a difference needs a call, and a screen that scrolls sideways is a problem', () => {
  const differs = state({ rows: [{ kind: 'Link', text: 'Help', status: 'extra' }] });
  assert.match(galleryProblems(gallery([differs]), facts())[0], /no call/);
  assert.deepEqual(galleryProblems(gallery([differs]), facts({ calls: { 'sign-in': { Help: { call: 'mockup', note: 'Redrawn next.' } } } })), []);
  assert.match(galleryProblems(gallery([differs]), facts({ calls: { 'sign-in': { Help: { call: 'later' } } } }))[0], /bug or mockup/);
  assert.match(galleryProblems(gallery([state({ fits: { 1440: true, 390: false } })]), facts())[0], /scrolls sideways at 390/);
});
