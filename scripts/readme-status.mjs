// Keeps the status table in README.md in step with the records in 00_Process.
// The table sits between two markers and is built from features.json, never edited by hand.
//
//   node scripts/readme-status.mjs            rewrite the table
//   node scripts/readme-status.mjs --check    run before every commit
import { readFileSync, writeFileSync } from 'node:fs';

const README = 'README.md';
const START = '<!-- status:start -->';
const END = '<!-- status:end -->';

const complete = (record) => Boolean(record && (record.done || record.notNeeded));
const cell = (text) => String(text).replace(/\|/g, '\\|');

// One row per feature: its stage, and how many of that stage's steps are complete.
export function statusTable(stages, features) {
  const rows = features.map((feature) => {
    const stage = stages.find((s) => s.id === feature.stage);
    if (!stage) throw new Error(`${feature.id}: unknown stage "${feature.stage}"`);
    const records = feature.steps?.[stage.id] ?? {};
    const total = stage.steps.length;
    const done = stage.steps.filter((s) => complete(records[s.id])).length;
    const progress = done === total ? `All ${total} steps complete` : `${done} of ${total} steps complete`;
    return `| ${cell(feature.title)} | ${cell(stage.name)} | ${progress} |`;
  });
  return ['| Area | Stage | Progress |', '|---|---|---|', ...rows].join('\n');
}

// The text between the markers, or null when the README has no markers.
export function readStatus(readme) {
  const text = readme.replace(/\r\n/g, '\n');
  const from = text.indexOf(START);
  const to = text.indexOf(END);
  if (from < 0 || to < from) return null;
  return text.slice(from + START.length, to).trim();
}

// The README with the table between the markers replaced. Nothing else changes.
export function applyStatus(readme, table) {
  const text = readme.replace(/\r\n/g, '\n');
  const from = text.indexOf(START);
  const to = text.indexOf(END);
  if (from < 0 || to < from) throw new Error(`${README} needs a ${START} line and a ${END} line around its status table`);
  return `${text.slice(0, from + START.length)}\n${table}\n${text.slice(to)}`;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const stages = JSON.parse(readFileSync('00_Process/stages.json', 'utf8')).stages;
  const features = JSON.parse(readFileSync('00_Process/features.json', 'utf8')).features;
  const table = statusTable(stages, features);
  const readme = readFileSync(README, 'utf8');
  if (process.argv.includes('--check')) {
    if (readStatus(readme) !== table) {
      console.error(`The status table in ${README} does not match the records. Run: npm run build:readme`);
      process.exit(1);
    }
    console.log('README status table matches the records.');
  } else {
    writeFileSync(README, applyStatus(readme, table));
    console.log(`Wrote the status table in ${README}.`);
  }
}
