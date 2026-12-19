// Checks reader-facing text before a commit. See docs/WRITING.md.
// Usage: node scripts/check-text.mjs          (staged text files)
//        node scripts/check-text.mjs --all    (every tracked text file)
//        node scripts/check-text.mjs a.md b.md
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const MAX_WORDS = 30;
const TEXT_FILE = /\.(md|mdx|txt|html)$/i;
const FILLER = ['seamless', 'seamlessly', 'robust', 'leverage', 'leverages', 'utilize', 'utilizes', 'cutting-edge', 'world-class', 'best-in-class', 'game-changing', 'revolutionary', 'synergy'];
const UNFINISHED = ['todo', 'tbd', 'lorem ipsum', 'fixme', 'xxx'];
const FIRST_PERSON = ['I', 'my', 'me', 'myself', 'mine'];
const BRITISH = { colour: 'color', colours: 'colors', licence: 'license', behaviour: 'behavior', favour: 'favor', favourite: 'favorite', organise: 'organize', organised: 'organized', organisation: 'organization', centre: 'center', programme: 'program', cheque: 'check', catalogue: 'catalog', analyse: 'analyze' };

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter(Boolean);
}

function filesToCheck(argv) {
  const named = argv.filter((a) => !a.startsWith('--'));
  if (named.length) return named;
  const list = argv.includes('--all') ? git(['ls-files']) : git(['diff', '--cached', '--name-only', '--diff-filter=ACM']);
  return list.filter((f) => TEXT_FILE.test(f));
}

// Returns the prose of a Markdown file, line by line, with code, links and table rules blanked.
function proseLines(text) {
  let inCode = false;
  return text.split(/\r?\n/).map((line) => {
    if (/^\s*```/.test(line)) { inCode = !inCode; return ''; }
    if (inCode) return '';
    if (/^\s*\|?\s*:?-{3,}/.test(line)) return '';
    return line
      .replace(/`[^`]*`/g, ' ')
      .replace(/\*\*|__/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/https?:\/\/\S+/g, ' ');
  });
}

const INLINE = /^(a|abbr|b|code|em|i|q|small|span|strong|sub|sup|u)$/i;
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&middot;': ' ' };

// Returns the visible text of an HTML page as blocks, each with the source line it starts on.
// Scripts, styles and drawings are skipped. Inline elements stay inside their sentence.
function htmlBlocks(text) {
  const blocks = [];
  let current = '';
  let startLine = 1;
  let line = 1;
  let skipUntil = null;
  const flush = () => { if (current.trim()) blocks.push({ line: startLine, text: current.replace(/\s+/g, ' ').trim() }); current = ''; };
  for (const part of text.split(/(<[^>]*>)/)) {
    if (part.startsWith('<')) {
      const tag = (part.match(/^<\/?\s*([A-Za-z0-9]+)/) || [])[1] || '';
      const closing = part.startsWith('</');
      if (skipUntil) { if (closing && tag.toLowerCase() === skipUntil) skipUntil = null; }
      else if (/^(script|style|svg)$/i.test(tag) && !closing && !part.endsWith('/>')) { skipUntil = tag.toLowerCase(); }
      else if (tag.toLowerCase() === 'q') current += '"';
      else if (!INLINE.test(tag)) flush();
    } else if (!skipUntil) {
      if (!current.trim()) startLine = line + (part.match(/^\s*/)[0].split('\n').length - 1);
      current += part.replace(/&[a-z#0-9]+;/gi, (e) => ENTITIES[e] ?? ' ');
    }
    line += part.split('\n').length - 1;
  }
  flush();
  return blocks;
}

function wordRe(word) {
  return new RegExp('(^|[^A-Za-z])' + word.replace(/[-]/g, '[- ]') + '(?![A-Za-z])', 'i');
}

export function checkText(name, text) {
  const problems = [];
  // For HTML, every block becomes its own paragraph, and problems point at the block's source line.
  const blocks = /\.html?$/i.test(name) ? htmlBlocks(text) : null;
  const lines = blocks ? blocks.flatMap((b) => [b.text, '']) : proseLines(text);
  const lineOf = (i) => (blocks ? blocks[i >> 1].line : i + 1);
  const add = (i, msg) => problems.push(`${name}:${lineOf(i)}: ${msg}`);

  lines.forEach((raw, i) => {
    if (/[–—]/.test(raw)) add(i, 'long dash; use a comma, a colon or two sentences');
    // Words inside double quotes are examples being discussed, not text in use.
    const line = raw.replace(/"[^"]*"/g, ' ');
    for (const w of FILLER) if (wordRe(w).test(line)) add(i, `filler word "${w}"`);
    for (const w of UNFINISHED) if (wordRe(w).test(line)) add(i, `unfinished text "${w}"`);
    for (const [uk, us] of Object.entries(BRITISH)) if (wordRe(uk).test(line)) add(i, `British spelling "${uk}"; use "${us}"`);
    for (const w of FIRST_PERSON) {
      if (new RegExp("(^|[^A-Za-z'])" + w + "(?![A-Za-z])", w === 'I' ? '' : 'i').test(line)) add(i, `first person "${w}"; describe the product or speak to the reader`);
    }
    const rep = line.match(/(^|[^A-Za-z0-9])([A-Za-z]+) \2(?![A-Za-z0-9])/i);
    if (rep) add(i, `repeated word "${rep[2]}"`);
  });

  // Sentences are counted within a paragraph or list item, so a wrapped sentence is still one sentence.
  let block = [];
  let start = 0;
  const flush = () => {
    const joined = block.join(' ').replace(/^\s*([-*>]|\d+\.|#+|\|)\s*/, '').replace(/\|/g, '. ');
    for (const s of joined.split(/(?<=[.!?:])\s+/)) {
      const words = s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
      if (words.length > MAX_WORDS) add(start, `sentence of ${words.length} words (limit ${MAX_WORDS}): "${words.slice(0, 8).join(' ')}..."`);
    }
    block = [];
  };
  lines.forEach((line, i) => {
    const newItem = /^\s*([-*]|\d+\.|#+|\|)\s/.test(line);
    if (line.trim() === '' || newItem) flush();
    if (line.trim() !== '') { if (!block.length) start = i; block.push(line); }
  });
  flush();
  return problems;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const files = filesToCheck(process.argv.slice(2));
  const problems = files.flatMap((f) => checkText(f, readFileSync(f, 'utf8')));
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error(`\nText check failed: ${problems.length} problem(s) in ${files.length} file(s). See docs/WRITING.md.`);
    process.exit(1);
  }
  console.log(`Text check passed: ${files.length} file(s).`);
  if (files.length) console.log('Now confirm accuracy and tone by hand: docs/WRITING.md, part 2.');
}
