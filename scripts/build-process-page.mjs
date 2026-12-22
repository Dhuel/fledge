// Builds 00_Process/index.html from the step records, so the page can never
// disagree with the stage gate.
//
//   node scripts/build-process-page.mjs           write the page
//   node scripts/build-process-page.mjs --check   fail if the page is out of date
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { sprintEnd } from './sprints.mjs';

const OUT = '00_Process/index.html';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const label = (id) => id.replace('_', ' ');
const complete = (r) => Boolean(r && (r.done || r.notNeeded));

const PLACES = [
  ['00_Process', 'All stages', 'The stages, the steps each one needs, the sprints, and where every feature stands. This page.'],
  ['01_Design', 'Design', 'Mockups, the options considered, and every design decision with its reason.'],
  ['scripts', 'All stages', 'The checks that run before each commit, and the stage gate.'],
  ['tests', 'Build', 'The tests, written before the code they cover.'],
  ['.github', 'Review and Release', 'The automated checks on GitHub, the issue forms and the pull request checklist.'],
  ['docs', 'All stages', 'The writing checklist.'],
];

const CSS = `*{box-sizing:border-box}
body{margin:0;background:#f6f8fb;color:#172033;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:14px;line-height:20px}
.wrap{max-width:1200px;margin:0 auto;padding:24px 16px 64px}
a{color:#7e22ce;font-weight:600;display:inline-flex;align-items:center;min-height:44px}
a:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
h1{margin:0;font-size:30px;line-height:36px;font-weight:600}
h2{margin:32px 0 8px;font-size:18px;line-height:28px;font-weight:600}
h3{margin:0;font-size:16px;line-height:24px;font-weight:600}
p{margin:4px 0 0}
.muted{color:#667085}
.strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:16px 0 0;padding:0;list-style:none}
.strip li{border:1px solid #d9e0ea;border-radius:8px;background:#fff;padding:10px 12px}
.strip li.here{border-color:#7e22ce;box-shadow:0 0 0 1px #7e22ce}
.strip b{display:block;font-weight:600}
.box{overflow-x:auto;border:1px solid #d9e0ea;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05)}
table{border-collapse:collapse;width:100%;min-width:640px}
th,td{text-align:left;vertical-align:top;padding:8px 12px;border-top:1px solid #d9e0ea}
th{border-top:0;font-size:12px;line-height:16px;text-transform:uppercase;color:#667085;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:12px}
.card{border:1px solid #d9e0ea;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05);padding:16px;display:flex;flex-direction:column;gap:8px}
.card ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px}
.grid.wide{grid-template-columns:repeat(auto-fill,minmax(min(420px,100%),1fr))}
.bar{display:flex;gap:3px;height:8px}
.bar span{flex:1;border-radius:4px;background:#d9e0ea}
.bar span.on{background:#7e22ce}
.badge{display:inline-flex;align-items:center;min-height:24px;border:1px solid;border-radius:6px;padding:2px 8px;font-size:12px;line-height:16px;font-weight:600}
.plain{border-color:#d9e0ea;background:#fff;color:#475467}
.ok{border-color:rgba(21,128,61,.35);background:rgba(21,128,61,.1);color:#15803d}
.wait{border-color:rgba(180,83,9,.35);background:rgba(180,83,9,.1);color:#b45309}
.done{color:#15803d}.open{color:#b45309;font-weight:600}.na{color:#667085}`;

function stepLine(step, record = {}) {
  if (record.done) return `<li class="done">Done ${esc(record.done)}: ${esc(step.label)}${record.note ? ' (' + esc(record.note) + ')' : ''}</li>`;
  if (record.notNeeded) return `<li class="na">${esc(step.label)}. Not needed: ${esc(record.notNeeded)}</li>`;
  return `<li class="open">Open: ${esc(step.label)}${record.note ? ' (' + esc(record.note) + ')' : ''}</li>`;
}

function sprintFor(sprintData, feature) {
  const sprint = (sprintData?.sprints ?? []).filter((s) => (s.items ?? []).some((i) => i.feature === feature.id)).pop();
  return sprint ? `Sprint ${esc(sprint.id)}, ${(STATUS[sprint.status] ?? sprint.status).toLowerCase()}` : 'Not in a sprint yet';
}

function card(stages, features, feature, sprintData) {
  const stage = stages.find((s) => s.id === feature.stage);
  const records = feature.steps?.[stage.id] ?? {};
  const doneCount = stage.steps.filter((s) => complete(records[s.id])).length;
  const follows = features.find((f) => f.id === feature.after);
  const dataCount = (feature.data ?? []).length;
  const ready = doneCount === stage.steps.length;
  return `<div class="card">
<h3>${feature.order ? feature.order + '. ' : ''}${esc(feature.title)}</h3>
<p class="muted">${label(stage.id)}${follows ? '. Follows ' + esc(follows.title) : ''}${dataCount ? '. ' + dataCount + ' data item' + (dataCount === 1 ? '' : 's') + ' tracked' : ''}</p>
<p><span class="badge plain">${sprintFor(sprintData, feature)}</span></p>
<div class="bar" role="img" aria-label="${doneCount} of ${stage.steps.length} steps complete">${stage.steps.map((s) => `<span${complete(records[s.id]) ? ' class="on"' : ''}></span>`).join('')}</div>
<p><span class="badge ${ready ? 'ok' : 'wait'}">${doneCount} of ${stage.steps.length} steps complete</span></p>
<ul>
${stage.steps.map((s) => stepLine(s, records[s.id])).join('\n')}
</ul>
${feature.design ? `<p><a href="../01_Design/${esc(feature.design)}">See its design</a></p>` : ''}
</div>`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (day) => { const [y, m, d] = day.split('-').map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const STATUS = { planning: 'Planning', active: 'In progress', closed: 'Closed' };

function sprintCard(data, features, sprint) {
  const allItems = sprint.items ?? [];
  const doneItems = allItems.filter((i) => i.done).length;
  const items = (sprint.items ?? []).map((item) => {
    const feature = features.find((f) => f.id === item.feature);
    return `<li class="${item.done ? 'done' : 'open'}">${item.done ? 'Done ' + esc(item.done) : 'Open'}: ${esc(item.title)}${feature ? ` <span class="muted">(${esc(feature.title)}, ${label(feature.stage)})</span>` : ''}</li>`;
  }).join('\n');
  return `<div class="card">
<h3>Sprint ${esc(sprint.id)}: ${esc(sprint.name)} <span class="badge ${sprint.status === 'closed' ? 'ok' : 'wait'}">${STATUS[sprint.status] ?? esc(sprint.status)}</span></h3>
<p class="muted">${longDate(sprint.start)} to ${longDate(sprint.end)}.${sprint.status === 'closed' && sprint.end !== sprintEnd(sprint.start, data.lengthDays) ? ' Closed early.' : ` ${data.lengthDays} days.`}</p>
<p>${esc(sprint.goal)}</p>
<p><span class="badge ${doneItems === allItems.length && allItems.length ? 'ok' : 'wait'}">${doneItems} of ${allItems.length} items done</span></p>
<ul>
${items}
</ul>
${sprint.record ? `<p><a href="https://github.com/Dhuel/fledge/blob/main/00_Process/${esc(sprint.record)}">${sprint.status === 'closed' ? 'Read the sprint review and lessons' : 'Read the sprint plan'}</a></p>\n` : ''}<p class="muted">Sprint steps</p>
<ul>
${data.steps.map((s) => stepLine(s, sprint.steps?.[s.id])).join('\n')}
</ul>
</div>`;
}

export function renderProcessPage(stages, features, sprintData = null) {
  const sprints = sprintData?.sprints?.length ? `
<h2>Sprints</h2>
<p class="muted">Work is planned in ${sprintData.lengthDays}-day sprints, numbered from 000. Each one is planned, reviewed and closed with its lessons written down. A sprint that finishes early closes early, and the next starts the day after.</p>
<div class="grid wide">
${sprintData.sprints.map((s) => sprintCard(sprintData, features, s)).join('\n')}
</div>
` : '';
  const strip = stages.map((s) => {
    const here = features.filter((f) => f.stage === s.id).length;
    return `<li${here ? ' class="here"' : ''}><b>${label(s.id)}</b><span class="muted">${here} feature${here === 1 ? '' : 's'} here. ${s.steps.length} steps to leave.</span></li>`;
  }).join('\n');
  const stageRows = stages.map((s) => `<tr><td>${label(s.id)}</td><td>${s.steps.map((x) => esc(x.label)).join('. ')}.</td></tr>`).join('\n');
  const placeRows = PLACES.map(([folder, stage, what]) => `<tr><td><b>${folder}</b></td><td>${stage}</td><td>${what}</td></tr>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fledge process: where everything stands</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
${CSS}
</style>
</head>
<body>
<div class="wrap">
<h1>Where everything stands</h1>
<p class="muted">Every feature moves through six stages in order. It moves on only when each step of its stage is marked complete. This page is built from the same records the stage gate checks.</p>
<p><a href="../01_Design/index.html">Design hub: every decision and its record</a></p>
<p><a href="../01_Design/repository.html">Repository: what is in it</a></p>

<ol class="strip">
${strip}
</ol>
${sprints}
<h2>Features</h2>
<div class="grid">
${features.map((f) => card(stages, features, f, sprintData)).join('\n')}
</div>

<h2>What each stage needs</h2>
<div class="box"><table>
<thead><tr><th>Stage</th><th>Steps that must be complete</th></tr></thead>
<tbody>
${stageRows}
</tbody></table></div>

<h2>Where to find things</h2>
<div class="box"><table>
<thead><tr><th>Folder</th><th>Stage</th><th>What it holds</th></tr></thead>
<tbody>
${placeRows}
</tbody></table></div>
<p class="muted">A stage gets its own numbered folder when the first feature reaches it.</p>
</div>
</body>
</html>
`;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const stages = JSON.parse(readFileSync('00_Process/stages.json', 'utf8')).stages;
  const features = JSON.parse(readFileSync('00_Process/features.json', 'utf8')).features;
  const sprintData = existsSync('00_Process/sprints.json') ? JSON.parse(readFileSync('00_Process/sprints.json', 'utf8')) : null;
  const page = renderProcessPage(stages, features, sprintData);
  if (process.argv.includes('--check')) {
    const current = existsSync(OUT) ? readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
    if (current !== page) {
      console.error(`${OUT} is out of date. Run: npm run build:process`);
      process.exit(1);
    }
    console.log('Process page is up to date.');
  } else {
    writeFileSync(OUT, page);
    console.log(`Wrote ${OUT}.`);
  }
}
