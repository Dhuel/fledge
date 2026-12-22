// Checks the design pages against four of the standards in 01_Design/process/working-rules.html.
//   1. Every drawing has a text description.
//   2. Every stated contrast figure is recalculated from its two colors and must match.
//   3. Every drawn screen lists at least one way out: an action and where it leads.
//   4. Every screen a button opens is drawn on the page or named in a caption on it.
//
//   node scripts/check-design.mjs            every tracked page under 01_Design and 00_Process
//   node scripts/check-design.mjs a.html     the pages named
//
// How a page states a contrast figure so it can be checked:
//   <b data-contrast="#ffffff,#24324a">12.9 to 1</b>
// Several figures in one statement list their pairs in order, separated by semicolons.
//
// How a drawn screen lists its ways out:
//   <div class="d-frame" data-leads="Save and continue = step 2 | Cancel = Home">
//
// Pages drawn before the fourth check existed are listed in scripts/design/standard-12-pending.json.
// The check reports them without failing, and fails when a listed page no longer needs to be there.
//   node scripts/check-design.mjs --destinations     list every screen that is opened but not shown or named
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const THRESHOLDS = [3, 4.5];
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

function luminance(hex) {
  const channel = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// The contrast of two colors, as the Web Content Accessibility Guidelines define it.
export function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Drawings with no text description. A drawing inside another drawing shares its description.
export function drawingProblems(html) {
  const problems = [];
  let depth = 0;
  for (const m of html.matchAll(/<svg\b[^>]*>|<\/svg>|<img\b[^>]*>/gi)) {
    const tag = m[0];
    if (/^<\/svg/i.test(tag)) { depth = Math.max(0, depth - 1); continue; }
    if (/^<img/i.test(tag)) {
      if (!/\balt="[^"]*\S[^"]*"/.test(tag) && !/\balt=""/.test(tag)) problems.push({ line: lineOf(html, m.index), message: 'A picture has no text description. Add an alt text.' });
      continue;
    }
    const outer = depth === 0;
    if (!tag.endsWith('/>')) depth += 1;
    if (!outer) continue;
    const hidden = /\baria-hidden="true"/.test(tag);
    const described = /\brole="img"/.test(tag) && /\baria-label="[^"]*\S[^"]*"/.test(tag);
    if (!hidden && !described) problems.push({ line: lineOf(html, m.index), message: 'A drawing has no text description. Add role="img" and an aria-label, or mark it as decoration.' });
  }
  return problems;
}

const figures = (text) => {
  const m = text.match(/((?:\d+(?:\.\d+)?(?:\s*,\s*|\s+and\s+)?)+)\s+to 1\b/);
  return m ? m[1].match(/\d+(?:\.\d+)?/g).map(Number) : [];
};

// Contrast figures that do not match their colors, and figures stated without colors.
export function contrastProblems(html) {
  const problems = [];
  const stated = /<([a-z0-9]+)\b[^>]*\bdata-contrast="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/gi;
  for (const m of html.matchAll(stated)) {
    const line = lineOf(html, m.index);
    const pairs = m[2].split(';').map((p) => p.split(',').map((c) => c.trim()));
    const numbers = figures(m[3].replace(/<[^>]+>/g, ' '));
    if (pairs.some((p) => p.length !== 2 || !p.every((c) => /^#[0-9a-f]{6}$/i.test(c)))) {
      problems.push({ line, message: `The colors "${m[2]}" are not pairs of six-digit colors.` });
    } else if (numbers.length !== pairs.length) {
      problems.push({ line, message: `${numbers.length} contrast figure(s) are stated for ${pairs.length} pair(s) of colors.` });
    } else {
      pairs.forEach(([a, b], i) => {
        const real = Math.round(contrastRatio(a, b) * 10) / 10;
        if (real !== numbers[i]) problems.push({ line, message: `${a} against ${b} measures ${real} to 1, and the page says ${numbers[i]} to 1.` });
      });
    }
  }
  // Blank what has been checked and what is not prose, keeping line numbers.
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  const rest = html.replace(stated, blank).replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, blank).replace(/<[^>]+>/g, blank);
  for (const m of rest.matchAll(/(\d+(?:\.\d+)?)\s+to 1\b/g)) {
    if (!THRESHOLDS.includes(Number(m[1]))) problems.push({ line: lineOf(rest, m.index), message: `"${m[0]}" is stated without its two colors. Add data-contrast to it.` });
  }
  return problems;
}

// Drawn screens that do not list a way out. A screen is an element with the class d-frame.
export function flowProblems(html) {
  const problems = [];
  for (const m of html.matchAll(/<[a-z0-9]+\b[^>]*\bclass="([^"]*)"[^>]*>/gi)) {
    if (!m[1].split(/\s+/).includes('d-frame')) continue;
    const leads = (m[0].match(/\bdata-leads="([^"]*)"/) || [])[1] ?? '';
    const pairs = leads.split('|').map((p) => p.split('=').map((s) => s.trim()));
    const good = leads.trim() !== '' && pairs.every((p) => p.length === 2 && p[0] && p[1]);
    if (!good) problems.push({ line: lineOf(html, m.index), message: 'A drawn screen lists no way out. Add data-leads with each action and where it leads.' });
  }
  return problems;
}

// Where a way out leads, cut down to the name of the screen: "the same Home, with the note open" becomes "home".
export function destinationName(text) {
  return text.toLowerCase().replace(/&[a-z]+;|&#\d+;/g, ' ').split(',')[0].replace(/^\s*(the same|the|that)\s+/, '').replace(/\s+/g, ' ').trim();
}

// Screens that a button opens but the page neither draws nor names in a caption.
export function destinationProblems(html) {
  const frames = [...html.matchAll(/<[a-z0-9]+\b[^>]*\bclass="([^"]*)"[^>]*>/gi)].filter((m) => m[1].split(/\s+/).includes('d-frame'));
  const drawn = frames.map((m) => (m[0].match(/\bdata-screen="([^"]*)"/) || [])[1] ?? '');
  const captions = [...html.matchAll(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/gi)].map((m) => m[1].replace(/<[^>]+>/g, ' '));
  const known = [...drawn, ...captions].join(' \n ').toLowerCase().replace(/&[a-z]+;|&#\d+;/g, ' ').replace(/\s+/g, ' ');
  const problems = [];
  const seen = new Set();
  for (const m of frames) {
    const leads = (m[0].match(/\bdata-leads="([^"]*)"/) || [])[1] ?? '';
    for (const pair of leads.split('|')) {
      const where = pair.split('=')[1];
      if (!where) continue;
      const name = destinationName(where);
      if (!name || known.includes(name) || seen.has(name)) continue;
      seen.add(name);
      problems.push({ line: lineOf(html, m.index), message: `A button opens "${name}", which is not drawn on this page and not named in a caption.` });
    }
  }
  return problems;
}

const PENDING_FILE = 'scripts/design/standard-12-pending.json';

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const named = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const files = named.length ? named : execFileSync('git', ['ls-files', '01_Design', '00_Process'], { encoding: 'utf8' })
    .split('\n').map((s) => s.trim()).filter((f) => /\.html$/i.test(f));
  const listAll = process.argv.includes('--destinations');
  const pending = new Set(JSON.parse(readFileSync(PENDING_FILE, 'utf8')));
  let count = 0;
  let waiting = 0;
  for (const file of files) {
    const html = readFileSync(file, 'utf8');
    const where = destinationProblems(html);
    const held = pending.has(file.replace(/\\/g, '/'));
    if (listAll) { for (const p of where) console.log(`${file}:${p.line}: ${p.message}`); }
    if (held && where.length === 0) where.push({ line: 1, message: `This page now shows or names every screen it opens. Remove it from ${PENDING_FILE}.` });
    else if (held) { waiting += 1; where.length = 0; }
    for (const p of [...drawingProblems(html), ...contrastProblems(html), ...flowProblems(html), ...(listAll ? [] : where)]) {
      console.error(`${file}:${p.line}: ${p.message}`);
      count += 1;
    }
  }
  if (waiting) console.log(`${waiting} page(s) drawn before the twelfth standard still wait to be redrawn. See ${PENDING_FILE}.`);
  if (count) { console.error(`Design check failed: ${count} problem(s).`); process.exit(1); }
  console.log(`Design check passed: ${files.length} page(s).`);
}
