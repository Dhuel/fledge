// Checks the gallery, where each built screen is shown beside its drawing.
// The gallery is 01_Design/gallery.html. Its pictures and its record are in 01_Design/gallery.
// The record is written by `npm run gallery:capture`, which opens every built screen in a real browser.
//
//   node scripts/check-gallery.mjs     fail if the gallery is missing a screen or is out of date
//
// The check fails when:
//   a feature that is built has no comparison, or one of its drawings has none;
//   a picture is missing;
//   the app or a drawing has changed since the pictures were taken;
//   a difference has no call, which is "bug" or "mockup";
//   a built screen scrolls sideways.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

export const GALLERY_DIR = '01_Design/gallery';
export const RECORD = `${GALLERY_DIR}/gallery.json`;
export const CALLS = `${GALLERY_DIR}/calls.json`;
export const FEATURES = '00_Process/features.json';
// A feature is compared once it is built. These are the stages from Build on.
const BUILT_STAGES = ['03_Build', '04_Review', '05_Release', '06_Learn'];

export const hashText = (text) => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
const squeeze = (text) => text.replace(/\s+/g, '');
const tidy = (text) => text.replace(/\s+/g, ' ').trim();

// The part of a design page that draws one screen: from its name to its caption.
export function drawingFragment(html, name) {
  const start = html.indexOf(`data-screen="${name}"`);
  if (start < 0) return null;
  const from = html.indexOf('>', start) + 1;
  const to = html.indexOf('<figcaption', from);
  return html.slice(from, to < 0 ? undefined : to);
}

// Every drawing a design page holds, by name, with a short code that changes when the drawing does.
export function drawingHashesOf(html) {
  const hashes = {};
  for (const [, name] of html.matchAll(/data-screen="([^"]*)"/g)) hashes[name] = hashText(drawingFragment(html, name));
  return hashes;
}

// Compares the words of a drawing with the words of the built screen, one row for each block of words.
// `values` fills each dashed box of the drawing with the sample value the built screen shows.
export function compareBlocks(drawing, built, values = {}) {
  const fill = (text) => Object.entries(values).reduce((t, [box, value]) => t.split(box).join(value), text);
  const builtAll = squeeze(built.map((b) => b.text).join(' '));
  const rows = [];
  let drawnAll = '';
  for (const item of drawing) {
    const text = tidy(fill(item.text));
    if (!text) continue;
    drawnAll += squeeze(text);
    const match = built.find((b) => squeeze(b.text) === squeeze(text));
    const row = { kind: match?.kind ?? item.kind, text, status: builtAll.includes(squeeze(text)) ? 'same' : 'missing' };
    if (text !== tidy(item.text)) row.sample = true;
    rows.push(row);
  }
  for (const item of built) {
    const text = tidy(item.text);
    if (text && !drawnAll.includes(squeeze(text))) rows.push({ kind: item.kind, text, status: 'extra' });
  }
  return rows;
}

// What is wrong with the gallery record, as sentences. An empty list means it is current.
export function galleryProblems(record, { features, appHash, drawingHashes, files, calls }) {
  const problems = [];
  if (record.appHash !== appHash) problems.push('The app has changed since the pictures were taken.');
  for (const feature of features) {
    const drawings = drawingHashes[feature.id];
    if (!drawings || !BUILT_STAGES.includes(feature.stage)) continue;
    const states = record.features.find((f) => f.id === feature.id)?.states ?? [];
    if (!states.length) { problems.push(`${feature.title} is built and has no comparison.`); continue; }
    for (const name of Object.keys(drawings)) {
      if (!states.some((s) => s.name === name)) problems.push(`${feature.title}: the drawing "${name}" has no comparison.`);
    }
    for (const state of states) {
      const where = `${feature.title}, ${state.name}`;
      if (drawings[state.name] !== state.drawingHash) problems.push(`${where}: the drawing has changed since its picture was taken.`);
      for (const file of Object.values(state.pictures)) if (!files.has(file)) problems.push(`${where}: the picture ${file} is missing.`);
      for (const [width, fits] of Object.entries(state.fits)) if (!fits) problems.push(`${where}: the built screen scrolls sideways at ${width} pixels.`);
      for (const row of state.rows.filter((r) => r.status !== 'same')) {
        const call = calls[state.id]?.[row.text];
        if (!call) problems.push(`${where}: "${row.text}" is ${row.status} and has no call.`);
        else if (!['bug', 'mockup'].includes(call.call)) problems.push(`${where}: the call for "${row.text}" must be bug or mockup.`);
      }
    }
  }
  return problems;
}

// A short code for the app as it stands: every tracked file the screens are built from.
export function appHashNow() {
  const files = execFileSync('git', ['ls-files', 'app', 'lib', 'proxy.ts'], { encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter(Boolean).sort();
  return hashText(files.map((f) => `${f}\n${readFileSync(f, 'utf8')}`).join('\n'));
}

// The drawings of every feature that has a screen record, read from the design pages.
export function drawingHashesNow(features) {
  const hashes = {};
  for (const feature of features) {
    const page = feature.design && `01_Design/${feature.design}`;
    if (!page || !page.includes('screens/') || !existsSync(page)) continue;
    hashes[feature.id] = drawingHashesOf(readFileSync(page, 'utf8'));
  }
  return hashes;
}

export const readJson = (file, otherwise) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : otherwise);

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const { features } = readJson(FEATURES);
  const record = readJson(RECORD, { appHash: null, features: [] });
  const problems = galleryProblems(record, {
    features,
    appHash: appHashNow(),
    drawingHashes: drawingHashesNow(features),
    files: new Set(existsSync(GALLERY_DIR) ? readdirSync(GALLERY_DIR) : []),
    calls: readJson(CALLS, {}),
  });
  if (problems.length) {
    for (const line of problems) console.error(line);
    console.error(`\nGallery check failed: ${problems.length} problem(s). Run: npm run build && npm run gallery:capture`);
    process.exit(1);
  }
  const count = record.features.reduce((n, f) => n + f.states.length, 0);
  console.log(`Gallery check passed: ${count} screen(s) compared with their drawings.`);
}
