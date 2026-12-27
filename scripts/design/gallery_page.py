# The gallery page: each built screen beside its drawing.
# The pictures and the rows of each comparison are in 01_Design/gallery/gallery.json,
# written by `npm run gallery:capture`. The stage of each feature is read from the
# stage records. Nothing on the page is typed by hand, so it cannot fall behind them.
import html
import json
import os

CSS = '''
.g-links{display:flex;flex-wrap:wrap;gap:0 20px}
.g-tiles{list-style:none;margin:0 0 16px;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px}
.g-tiles li{border:1px solid #d9e0ea;border-radius:8px;background:#fff;padding:10px 16px}
.g-tiles b{display:block;font-size:24px;line-height:32px;font-weight:600}
.g-state{border:1px solid #d9e0ea;border-radius:8px;padding:12px 16px;display:flex;flex-direction:column;gap:12px;min-width:0}
.g-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.g-head h3{margin:0;font-size:16px;line-height:24px;font-weight:600}
.g-pics{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);gap:16px;align-items:start}
.g-pics .g-wide{grid-column:1 / -1}
.g-pics figure{margin:0;display:flex;flex-direction:column;gap:6px;min-width:0}
.g-pics figcaption{font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;color:#667085}
.g-pics a{display:inline-block;max-width:100%;border:1px solid #d9e0ea;border-radius:8px;background:#f6f8fb;overflow:hidden;min-height:44px;align-self:flex-start}
.g-pics img{display:block;max-width:100%;height:auto}
.g-rows{border:1px solid #d9e0ea;border-radius:8px}
.g-rows>summary{padding:10px 12px;cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
.g-rows table{border-collapse:collapse;width:100%}
.g-rows th,.g-rows td{text-align:left;vertical-align:top;padding:8px 12px;border-top:1px solid #d9e0ea;font-size:14px;line-height:20px}
.g-rows th{font-size:12px;line-height:16px;text-transform:uppercase;color:#667085;font-weight:600}
.g-plain{margin:0}
@media (max-width:760px){.g-pics{grid-template-columns:minmax(0,1fr)}.g-rows th:nth-child(2),.g-rows td:nth-child(2){display:none}}
'''

STAGES = {'01_Design': 'Design', '02_Specification': 'Specification', '03_Build': 'Build', '04_Review': 'Review', '05_Release': 'Release', '06_Learn': 'Learn'}
RESULT = {'same': 'Same', 'missing': 'Missing from the build', 'extra': 'Not in the drawing'}
CALL = {'bug': 'Bug in the build', 'mockup': 'Drawing out of date'}
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
esc = html.escape


def day(text):
    y, m, d = text.split('-')
    return '%s %d, %s' % (MONTHS[int(m) - 1], int(d), y)


def load(root, rel, otherwise):
    path = os.path.join(root, rel)
    return json.load(open(path, encoding='utf-8')) if os.path.exists(path) else otherwise


def steps_of(feature, stages):
    stage = next(s for s in stages if s['id'] == feature['stage'])
    done = feature['steps'].get(stage['id'], {})
    finished = lambda step: bool(done.get(step['id'], {}).get('done') or done.get(step['id'], {}).get('notNeeded'))
    return stage, [s for s in stage['steps'] if not finished(s)]


def picture(state, key, label, alt):
    name = state['pictures'].get(key)
    if not name:
        return '<figure%s><figcaption>%s</figcaption><p class="d-muted g-plain">Not shown at this width. The drawing is of a phone.</p></figure>' % (' class="g-wide"' if key == '1440' else '', label)
    wide = ' class="g-wide"' if key == '1440' else ''
    w, h = state['sizes'][key]
    return '<figure%s><figcaption>%s</figcaption><a href="gallery/%s"><img src="gallery/%s" alt="%s" width="%d" height="%d" loading="lazy"></a></figure>' % (wide, label, name, name, esc(alt), w, h)


def state_block(state, calls):
    differ = [r for r in state['rows'] if r['status'] != 'same']
    badge = '<span class="d-badge d-done">Matches</span>' if not differ else '<span class="d-badge d-open">%d difference%s</span>' % (len(differ), '' if len(differ) == 1 else 's')
    widths = sorted(state['fits'], key=int, reverse=True)
    fits = 'No sideways scroll at %s pixels' % ' and '.join(widths) if all(state['fits'].values()) else 'Scrolls sideways'
    rows = []
    for row in sorted(state['rows'], key=lambda r: r['status'] == 'same'):
        result = RESULT[row['status']]
        if row['status'] != 'same':
            call = calls.get(state['id'], {}).get(row['text'])
            result = '<b>%s.</b> %s' % (result, '%s. %s' % (CALL[call['call']], esc(call['note'])) if call else 'No call yet.')
        elif row.get('sample'):
            result += ', with a sample value in the dashed box'
        rows.append('<tr><td>%s</td><td>%s</td><td>%s</td></tr>' % (esc(row['text']), row['kind'], result))
    name = esc(state['name'])
    return '''<div class="g-state" id="%s"><div class="g-head"><h3>%s</h3>%s<span class="d-muted">%s</span></div>
<div class="g-pics">%s%s%s</div>
<details class="g-rows"%s><summary>Element list: %d rows, %d the same</summary><div style="overflow-x:auto"><table><thead><tr><th>Words on the screen</th><th>Kind</th><th>Result</th></tr></thead><tbody>%s</tbody></table></div></details></div>''' % (
        state['id'], name, badge, fits,
        picture(state, 'drawing', 'Drawing', 'The drawing: %s' % state['name']),
        picture(state, '390', 'Built, at 390 pixels', 'The built screen at 390 pixels: %s' % state['name']),
        picture(state, '1440', 'Built, at 1440 pixels', 'The built screen at 1440 pixels: %s' % state['name']),
        ' open' if differ else '', len(state['rows']), len(state['rows']) - len(differ), ''.join(rows))


def page(root, font):
    features = load(root, '00_Process/features.json', {})['features']
    stages = load(root, '00_Process/stages.json', {})['stages']
    record = load(root, '01_Design/gallery/gallery.json', {'captured': None, 'features': []})
    calls = load(root, '01_Design/gallery/calls.json', {})
    shown = {f['id']: f['states'] for f in record['features']}
    screens = sorted([f for f in features if f.get('group') == 'Screens'], key=lambda f: f.get('order', 99))

    total = sum(len(s) for s in shown.values())
    matching = sum(1 for states in shown.values() for s in states if all(r['status'] == 'same' for r in s['rows']))
    waiting, sections = [], []
    for feature in screens:
        stage, left = steps_of(feature, stages)
        count = len(stage['steps'])
        title = esc(feature['title'])
        link = '<a href="%s">Design record</a>' % feature['design']
        for step in left:
            if step['id'] == 'owner-approved' and len(left) == 1:
                waiting.append('<li><a href="#%s">%s</a><span class="d-muted">%s</span></li>' % (feature['id'], title, step['label']))
        chip = '<span class="d-badge %s">%s: %d of %d steps</span>' % ('d-done' if not left else 'd-open', STAGES[stage['id']], count - len(left), count)
        states = shown.get(feature['id'])
        if states:
            body = '\n'.join(state_block(s, calls) for s in states)
            note = '%d screen%s compared' % (len(states), '' if len(states) == 1 else 's')
        else:
            body = '<p class="g-plain">Not built yet, so there is nothing to compare. Its drawings are on the design record.</p>'
            note = 'Drawn, not built'
        still = '<p class="g-plain d-muted">Still open in %s: %s.</p>' % (STAGES[stage['id']], '; '.join(s['label'] for s in left)) if left else ''
        sections.append('<details class="d-sec" id="%s"%s><summary><h2>%s</h2>%s<span class="d-muted">%s</span></summary><div class="d-body"><p class="g-plain">%s</p>%s%s</div></details>' % (
            feature['id'], ' open' if states else '', title, chip, note, link, still, body))

    need = '<div class="d-need"><h2>Waiting on the owner</h2><ul>%s</ul></div>' % ''.join(waiting) if waiting else ''
    taken = 'Pictures taken on %s from the built app, with made-up people.' % day(record['captured']) if record.get('captured') else 'No pictures have been taken yet.'
    tiles = '<ul class="g-tiles"><li><b>%d</b>screens compared</li><li><b>%d</b>match their drawing</li><li><b>%d</b>with differences</li><li><b>%d</b>waiting on the owner</li></ul>' % (total, matching, total - matching, len(waiting))
    return '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gallery | Fledge design</title>
%s
<link rel="stylesheet" href="design.css">
<style>
%s
</style>
</head>
<body>
<div class="d-wrap">
<p class="d-crumb"><a href="index.html">Design hub</a> / Gallery</p>
<div class="d-top">
<div><h1>Gallery</h1><p class="d-muted" style="margin:6px 0 0">Each built screen beside its drawing, in the order a person meets them. %s</p></div>
<div class="g-links"><a href="index.html">Design hub</a><a href="../00_Process/index.html">Process</a><a href="repository.html">Repository</a></div>
</div>
%s
%s
%s
</div>
</body>
</html>
''' % (font, CSS.strip(), taken, tiles, need, '\n'.join(sections))
