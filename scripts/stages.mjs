// The stage gate. A feature moves to the next stage only when every step of its
// current stage is marked complete. See 00_Process/README.md.
//
//   node scripts/stages.mjs status                  where every feature stands
//   node scripts/stages.mjs done <feature> <step> [note]
//   node scripts/stages.mjs advance <feature>       move on, or be told what is missing
//   node scripts/stages.mjs check                   run before every commit
import { readFileSync, writeFileSync } from 'node:fs';

const STAGES_FILE = '00_Process/stages.json';
const FEATURES_FILE = '00_Process/features.json';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const complete = (record) => Boolean(record && (record.done || record.notNeeded));

// The labels of the steps still open in one stage of a feature.
function openSteps(stage, feature) {
  const records = feature.steps?.[stage.id] ?? {};
  return stage.steps.filter((s) => !complete(records[s.id])).map((s) => s.label);
}

// What stops a feature from leaving the stage it is in.
export function blockers(stages, feature) {
  const stage = stages.find((s) => s.id === feature.stage);
  if (!stage) throw new Error(`${feature.id}: unknown stage "${feature.stage}"`);
  return openSteps(stage, feature);
}

// A feature that follows another may not leave a stage before that one has.
export function advance(stages, feature, features = []) {
  const index = stages.findIndex((s) => s.id === feature.stage);
  const open = blockers(stages, feature);
  if (open.length) throw new Error(`${feature.title} cannot leave ${stages[index].name}: ${open.join('; ')}`);
  const earlier = features.find((f) => f.id === feature.after);
  if (earlier && stages.findIndex((s) => s.id === earlier.stage) <= index) {
    throw new Error(`${feature.title} cannot leave ${stages[index].name} before ${earlier.title} does`);
  }
  if (index === stages.length - 1) throw new Error(`${feature.title} is already in the last stage`);
  feature.stage = stages[index + 1].id;
  return feature;
}

export function markDone(stages, feature, stepId, date, note) {
  const stage = stages.find((s) => s.id === feature.stage);
  if (!stage.steps.some((s) => s.id === stepId)) throw new Error(`${feature.id}: no step "${stepId}" in ${stage.name}`);
  feature.steps ??= {};
  feature.steps[stage.id] ??= {};
  const previous = feature.steps[stage.id][stepId] ?? {};
  feature.steps[stage.id][stepId] = { done: date, ...(note ?? previous.note ? { note: note ?? previous.note } : {}) };
  return feature;
}

// Every problem in the records. An empty list means the records are sound.
export function checkFeatures(stages, features) {
  const problems = [];
  for (const feature of features) {
    const at = stages.findIndex((s) => s.id === feature.stage);
    if (at < 0) { problems.push(`${feature.id}: unknown stage "${feature.stage}"`); continue; }
    for (const [stageId, records] of Object.entries(feature.steps ?? {})) {
      const index = stages.findIndex((s) => s.id === stageId);
      if (index < 0) { problems.push(`${feature.id}: unknown stage "${stageId}"`); continue; }
      const stage = stages[index];
      for (const [stepId, record] of Object.entries(records)) {
        if (!stage.steps.some((s) => s.id === stepId)) problems.push(`${feature.id}: unknown step "${stepId}" in ${stage.name}`);
        else if (record.done !== undefined && !DATE.test(record.done)) problems.push(`${feature.id}: step "${stepId}" needs a date like 2026-12-19`);
        else if (record.notNeeded !== undefined && !String(record.notNeeded).trim()) problems.push(`${feature.id}: step "${stepId}" is marked not needed without a reason`);
        else if (index > at && complete(record)) problems.push(`${feature.id}: step "${stepId}" is marked in ${stage.name} before the feature reached it`);
      }
    }
    if (feature.after) {
      const before = features.find((f) => f.id === feature.after);
      if (!before) problems.push(`${feature.id}: follows "${feature.after}", which is not a feature`);
      else if (stages.findIndex((s) => s.id === before.stage) < at) problems.push(`${feature.id}: is in ${stages[at].name}, ahead of "${before.id}", which it follows`);
    }
    for (const earlier of stages.slice(0, at)) {
      const open = openSteps(earlier, feature);
      if (open.length) problems.push(`${feature.id}: in ${stages[at].name} but ${earlier.name} is not complete: ${open.join('; ')}`);
    }
  }
  return problems;
}

function load() {
  return {
    stages: JSON.parse(readFileSync(STAGES_FILE, 'utf8')).stages,
    data: JSON.parse(readFileSync(FEATURES_FILE, 'utf8')),
  };
}

function find(data, id) {
  const feature = data.features.find((f) => f.id === id);
  if (!feature) throw new Error(`No feature "${id}". Known: ${data.features.map((f) => f.id).join(', ')}`);
  return feature;
}

function printStatus(stages, features) {
  for (const feature of features) {
    const stage = stages.find((s) => s.id === feature.stage);
    const open = openSteps(stage, feature);
    const follows = features.find((f) => f.id === feature.after);
    console.log(`\n${feature.order ? feature.order + '. ' : ''}${feature.title}  [${stage.id}]  ${stage.steps.length - open.length} of ${stage.steps.length} steps complete${follows ? '  (follows ' + follows.title + ')' : ''}`);
    for (const step of stage.steps) {
      const record = feature.steps?.[stage.id]?.[step.id] ?? {};
      const mark = record.done ? `done ${record.done}` : record.notNeeded ? 'not needed' : 'OPEN';
      const detail = record.notNeeded || record.note;
      console.log(`  ${mark.padEnd(15)} ${step.label}${detail ? '  (' + detail + ')' : ''}`);
    }
    console.log(open.length ? `  Blocked from the next stage by ${open.length} step(s).` : '  Ready for the next stage.');
  }
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const [command, id, stepId, ...rest] = process.argv.slice(2);
  try {
    const { stages, data } = load();
    if (command === 'check') {
      const problems = checkFeatures(stages, data.features);
      if (problems.length) throw new Error(problems.join('\n') + `\n\nStage check failed: ${problems.length} problem(s).`);
      console.log(`Stage check passed: ${data.features.length} feature(s).`);
    } else if (command === 'done') {
      markDone(stages, find(data, id), stepId, new Date().toISOString().slice(0, 10), rest.join(' ') || undefined);
      writeFileSync(FEATURES_FILE, JSON.stringify(data, null, 2) + '\n');
      console.log(`Marked "${stepId}" complete for ${id}. Now run: npm run build:process`);
    } else if (command === 'advance') {
      const feature = advance(stages, find(data, id), data.features);
      writeFileSync(FEATURES_FILE, JSON.stringify(data, null, 2) + '\n');
      console.log(`${feature.title} moved to ${feature.stage}. Now run: npm run build:process`);
    } else {
      printStatus(stages, data.features);
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
