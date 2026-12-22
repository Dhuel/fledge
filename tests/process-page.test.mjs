import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderProcessPage } from '../scripts/build-process-page.mjs';

const stages = [
  { id: '01_Design', name: 'Design', steps: [{ id: 'mockup-agreed', label: 'Mockup agreed' }, { id: 'access-defined', label: 'Access defined' }] },
  { id: '02_Specification', name: 'Specification', steps: [{ id: 'requirements-written', label: 'Requirements written' }] },
];
const features = [
  { id: 'sign-in', title: 'Sign-in screens', stage: '01_Design', order: 1, design: 'screens/1-sign-in.html',
    steps: { '01_Design': { 'mockup-agreed': { done: '2026-12-19', note: 'Agreed <in> review' } } },
    data: [{ item: 'Email address', use: 'Collected', source: 'Typed', stored: 'Not decided' }] },
  { id: 'home', title: 'Home', stage: '01_Design', order: 2, after: 'sign-in', design: 'screens/2-home-first-visit.html',
    steps: { '01_Design': { 'access-defined': { notNeeded: 'Nothing to protect' } } } },
];
const page = renderProcessPage(stages, features);

test('the page names every stage and every feature', () => {
  for (const text of ['01 Design', '02 Specification', 'Sign-in screens', 'Home']) assert.ok(page.includes(text), text);
});

test('a feature shows its progress and the steps still open', () => {
  assert.match(page, /1 of 2 steps complete/);
  assert.match(page, /Open: Access defined/);
});

test('a step marked not needed shows its reason', () => {
  assert.match(page, /Not needed: Nothing to protect/);
});

test('a feature that follows another says so', () => {
  assert.match(page, /Follows Sign-in screens/);
});

test('each feature links to its design record', () => {
  assert.ok(page.includes('href="../01_Design/screens/1-sign-in.html"'));
});

test('the count of data items is shown', () => {
  assert.match(page, /1 data item/);
});

test('text from the records is escaped', () => {
  assert.ok(page.includes('Agreed &lt;in&gt; review'));
  assert.equal(page.includes('<in>'), false);
});

test('the same records always produce the same page', () => {
  assert.equal(renderProcessPage(stages, features), page);
});

test('the page is a complete document with a title', () => {
  assert.ok(page.startsWith('<!DOCTYPE html>'));
  assert.match(page, /<title>[^<]+<\/title>/);
});

test('no column has a fixed width wider than a phone screen', () => {
  const fixed = [...page.matchAll(/minmax\((\d+)px,/g)].map((m) => Number(m[1]));
  assert.deepEqual(fixed.filter((px) => px > 358), []);
});
