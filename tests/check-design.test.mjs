import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, drawingProblems, contrastProblems, flowProblems } from '../scripts/check-design.mjs';

test('black on white measures 21 to 1, and the order of the colors does not matter', () => {
  assert.equal(Math.round(contrastRatio('#000000', '#ffffff')), 21);
  assert.equal(contrastRatio('#ffffff', '#000000'), contrastRatio('#000000', '#ffffff'));
});

test('a color measured against itself is 1 to 1', () => {
  assert.equal(contrastRatio('#7e22ce', '#7e22ce'), 1);
});

test('a drawing with a text description passes', () => {
  assert.deepEqual(drawingProblems('<svg role="img" aria-label="The mark on its grid"><path d="M0 0"/></svg>'), []);
});

test('a drawing marked as decoration passes', () => {
  assert.deepEqual(drawingProblems('<svg aria-hidden="true"><path d="M0 0"/></svg>'), []);
});

test('a drawing with no description is reported with its line', () => {
  const problems = drawingProblems('<p>Text</p>\n<svg viewBox="0 0 64 64"><path d="M0 0"/></svg>');
  assert.equal(problems.length, 1);
  assert.equal(problems[0].line, 2);
  assert.match(problems[0].message, /description/);
});

test('an empty description does not count', () => {
  assert.equal(drawingProblems('<svg role="img" aria-label=" "></svg>').length, 1);
});

test('a drawing inside a described drawing needs no description of its own', () => {
  const html = '<svg role="img" aria-label="The tile"><svg x="9" y="9" viewBox="0 0 64 64"><path d="M0 0"/></svg></svg>';
  assert.deepEqual(drawingProblems(html), []);
});

test('a picture without alternative text is reported', () => {
  assert.equal(drawingProblems('<img src="a.png">').length, 1);
  assert.deepEqual(drawingProblems('<img src="a.png" alt="The tile at 40 pixels">'), []);
});

test('a contrast figure that matches its two colors passes', () => {
  assert.deepEqual(contrastProblems('<b data-contrast="#ffffff,#24324a">12.9 to 1</b>'), []);
  assert.deepEqual(contrastProblems('<td data-contrast="#ffffff,#7e22ce">7.0 to 1</td>'), []);
});

test('a contrast figure that does not match its colors is reported with the right figure', () => {
  const problems = contrastProblems('<p>Intro</p>\n<b data-contrast="#ffffff,#24324a">9.9 to 1</b>');
  assert.equal(problems.length, 1);
  assert.equal(problems[0].line, 2);
  assert.match(problems[0].message, /12\.9/);
});

test('one statement may hold several figures, each with its own colors', () => {
  const ok = '<td data-contrast="#15803d,#ffffff;#b45309,#ffffff;#b42318,#ffffff">5.0, 5.0 and 6.6 to 1</td>';
  assert.deepEqual(contrastProblems(ok), []);
  const wrong = '<td data-contrast="#15803d,#ffffff;#b45309,#ffffff">5.0, 5.0 and 6.6 to 1</td>';
  assert.equal(contrastProblems(wrong).length, 1);
});

test('a contrast figure stated without its colors is reported', () => {
  const problems = contrastProblems('<p>The tile measures 7 to 1 against the card.</p>');
  assert.equal(problems.length, 1);
  assert.match(problems[0].message, /colors/);
});

test('the two standard thresholds may be stated without colors', () => {
  assert.deepEqual(contrastProblems('<p>A graphic needs at least 3 to 1, and text needs at least 4.5 to 1.</p>'), []);
});

test('figures inside a drawing, a style or a script are not read as statements', () => {
  assert.deepEqual(contrastProblems('<svg role="img" aria-label="x"><text>9 to 1</text></svg><style>/* 8 to 1 */</style>'), []);
});

test('a drawn screen that lists a way out passes', () => {
  assert.deepEqual(flowProblems('<div class="d-frame mk-x" data-screen="Step 1" data-leads="Save and continue = step 2 | Cancel = Home" inert></div>'), []);
});

test('a drawn screen with no way out listed is reported with its line', () => {
  const problems = flowProblems('<p>Text</p>\n<div class="d-frame" inert></div>');
  assert.equal(problems.length, 1);
  assert.equal(problems[0].line, 2);
  assert.match(problems[0].message, /way out/);
});

test('a way out needs both an action and where it leads', () => {
  assert.equal(flowProblems('<div class="d-frame" data-leads="Save = "></div>').length, 1);
  assert.equal(flowProblems('<div class="d-frame" data-leads="Save"></div>').length, 1);
  assert.equal(flowProblems('<div class="d-frame" data-leads=""></div>').length, 1);
});

test('only drawn screens are checked for ways out', () => {
  assert.deepEqual(flowProblems('<div class="d-framework">Not a screen</div><div class="card">A card</div>'), []);
});
