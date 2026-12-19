import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkText } from '../scripts/check-text.mjs';

const problems = (text) => checkText('sample.md', text);
const dash = String.fromCharCode(0x2014);

test('clean text has no problems', () => {
  assert.deepEqual(problems('# Title\n\nThis is a short, clear sentence. So is this one.\n'), []);
});

test('a sentence over 30 words is reported with its line', () => {
  const long = Array.from({ length: 31 }, (_, i) => 'word' + i).join(' ') + '.';
  const found = problems('Short one.\n\n' + long + '\n');
  assert.equal(found.length, 1);
  assert.match(found[0], /^sample\.md:3: sentence of 31 words/);
});

test('a sentence of exactly 30 words passes', () => {
  const ok = Array.from({ length: 30 }, (_, i) => 'word' + i).join(' ') + '.';
  assert.deepEqual(problems(ok + '\n'), []);
});

test('a bold lead-in and the sentence after it count as two sentences', () => {
  const rest = Array.from({ length: 25 }, (_, i) => 'word' + i).join(' ') + '.';
  assert.deepEqual(problems('**Each feature is planned as a whole.** ' + rest + '\n'), []);
});

test('a long dash is reported', () => {
  assert.match(problems('One thing ' + dash + ' and another.\n')[0], /long dash/);
});

test('filler, unfinished text, repeated words and British spelling are reported', () => {
  const found = problems('A seamless tool.\n\nTODO finish this.\n\nIt is the the best.\n\nPick a colour.\n').join('\n');
  assert.match(found, /filler word "seamless"/);
  assert.match(found, /unfinished text "todo"/);
  assert.match(found, /repeated word "the"/);
  assert.match(found, /British spelling "colour"; use "color"/);
});

test('words inside double quotes are examples and are not reported', () => {
  assert.deepEqual(problems('Avoid words such as "seamless" and "TODO".\n'), []);
});

test('code blocks, inline code and link targets are ignored', () => {
  const text = '```\ncolour TODO seamless\n```\n\nRun `colour --todo` or read [the guide](https://example.com/colour).\n';
  assert.deepEqual(problems(text), []);
});

test('each table cell is its own sentence', () => {
  const cell = Array.from({ length: 20 }, (_, i) => 'word' + i).join(' ');
  assert.deepEqual(problems('| ' + cell + ' | ' + cell + ' |\n'), []);
});

test('first-person statements about the author are reported', () => {
  const found = problems('I built this for my own use.\n\nIt taught me a lot.\n').join('\n');
  assert.match(found, /sample\.md:1: first person "I"/);
  assert.match(found, /sample\.md:1: first person "my"/);
  assert.match(found, /sample\.md:3: first person "me"/);
});

test('words that only contain those letters are not first person', () => {
  assert.deepEqual(problems('The README names the time and the item. It is in Phase II.\n'), []);
});

const html = (text) => checkText('page.html', text);

test('HTML: visible text is checked and reported with its source line', () => {
  const found = html('<html><body>\n<p>All good here.</p>\n<p>I chose the seamless option.</p>\n</body></html>').join('\n');
  assert.match(found, /page\.html:3: first person "I"/);
  assert.match(found, /page\.html:3: filler word "seamless"/);
});

test('HTML: scripts, styles, drawings and attributes are not text', () => {
  const page = '<style>.me{color:red}</style><script>var my = "TODO";</script>'
    + '<svg aria-label="my colour"><path d="M1 1"/></svg><p title="I">Plain words.</p>';
  assert.deepEqual(html(page), []);
});

test('HTML: quoted speech in a q element is exempt, like double quotes', () => {
  assert.deepEqual(html('<li>Feedback was <q>I need this on one page</q>.</li>'), []);
});

test('HTML: each block is its own sentence, even on one source line', () => {
  const cell = Array.from({ length: 20 }, (_, i) => 'word' + i).join(' ');
  assert.deepEqual(html('<li>' + cell + '</li><li>' + cell + '</li>'), []);
});

test('HTML: inline elements do not split a sentence', () => {
  const long = Array.from({ length: 16 }, (_, i) => 'word' + i).join(' ');
  const found = html('<p>' + long + ' <b>and</b> ' + long + '.</p>');
  assert.equal(found.length, 1);
  assert.match(found[0], /sentence of 33 words/);
});

test('a code such as N11A before the word A is not a repeated word', () => {
  assert.deepEqual(problems('N11A A letter T.\n'), []);
});
