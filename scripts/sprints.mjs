// Checks the sprint records in 00_Process/sprints.json.
//
//   node scripts/sprints.mjs check
//
// Sprints are numbered from 000 and run back to back. Each is planned at the same length.
// A sprint that finishes its work may close early, and the next one starts the day after.
import { readFileSync } from 'node:fs';

const FILE = '00_Process/sprints.json';
const STATUSES = ['planning', 'active', 'closed'];

export function sprintEnd(start, lengthDays) {
  const date = new Date(`${start}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + lengthDays - 1);
  return date.toISOString().slice(0, 10);
}

const dayAfter = (day) => sprintEnd(day, 2);

export function checkSprints(data, features = []) {
  const problems = [];
  const known = new Set(features.map((f) => f.id));
  const stepIds = (data.steps ?? []).map((s) => s.id);
  let previous = null;
  (data.sprints ?? []).forEach((sprint, index) => {
    const expected = String(index).padStart(3, '0');
    const name = `Sprint ${sprint.id}`;
    if (sprint.id !== expected) problems.push(`${name}: expected ${expected}. Sprints are numbered in order from 000.`);
    if (!STATUSES.includes(sprint.status)) problems.push(`${name}: status must be one of ${STATUSES.join(', ')}.`);
    const end = sprintEnd(sprint.start, data.lengthDays);
    if (sprint.status === 'closed') {
      if (sprint.end > end) problems.push(`${name}: cannot end after ${end}, ${data.lengthDays} days from its start.`);
      if (sprint.end < sprint.start) problems.push(`${name}: cannot end before it starts.`);
    } else if (sprint.end !== end) {
      problems.push(`${name}: must end ${end}, ${data.lengthDays} days from its start.`);
    }
    if (previous && sprint.start !== dayAfter(previous.end)) problems.push(`${name}: must start ${dayAfter(previous.end)}, the day after sprint ${previous.id} ends.`);
    for (const item of sprint.items ?? []) {
      if (item.feature && !known.has(item.feature)) problems.push(`${name}: item "${item.title}" names unknown feature ${item.feature}.`);
    }
    for (const id of Object.keys(sprint.steps ?? {})) {
      if (!stepIds.includes(id)) problems.push(`${name}: unknown step ${id}.`);
    }
    if (sprint.status !== 'planning' && !sprint.steps?.['plan-agreed']?.done) problems.push(`${name}: cannot be ${sprint.status} because its plan is not agreed.`);
    previous = sprint;
  });
  if ((data.sprints ?? []).filter((s) => s.status === 'active').length > 1) problems.push('Only one sprint can be active at a time.');
  return problems;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const data = JSON.parse(readFileSync(FILE, 'utf8'));
  const features = JSON.parse(readFileSync('00_Process/features.json', 'utf8')).features;
  const problems = checkSprints(data, features);
  if (problems.length) {
    for (const problem of problems) console.error(problem);
    process.exit(1);
  }
  console.log(`Sprint check passed: ${data.sprints.length} sprint(s).`);
}
