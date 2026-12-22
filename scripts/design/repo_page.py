# The repository page: what is in the repository and where each feature stands.
# Everything on it is read from the files git tracks and from the stage records,
# so the page cannot fall behind them. The build stops when a top-level file or
# folder has no description here, or when a description has nothing to describe.
import html
import json
import os
import subprocess

GITHUB = 'https://github.com/Dhuel/fledge'

# One line for each file or folder at the top of the repository, in the order shown.
GROUPS = [
    ('Stages', 'One folder for each stage a feature passes through, in order.', [
        ('00_Process', 'The stages, the sprints, the records of where each feature stands, and the decision ledger.'),
        ('01_Design', 'The design hub and one record for each design decision.'),
        ('02_Specification', 'What each feature must do, written before it is built.'),
        ('03_Build', 'How each feature was built and how to run it.'),
        ('04_Review', 'What was checked after the build, and what is still open.'),
        ('05_Release', None),
        ('06_Learn', None),
    ]),
    ('The app', 'The code that runs.', [
        ('app', 'The screens and the addresses the app answers on.'),
        ('lib', 'Sign-in, sessions, households and the database connection.'),
        ('db', 'The versioned scripts that make the database tables.'),
        ('proxy.ts', 'Sends a person who is not signed in to the sign-in screen.'),
        ('next.config.ts', 'Settings for Next.js.'),
        ('vercel.json', 'The schedule for the daily job.'),
        ('package.json', 'The packages the app needs and the commands it offers.'),
        ('package-lock.json', 'The exact package versions, so every install is the same.'),
        ('tsconfig.json', 'Settings for the type check.'),
        ('eslint.config.mjs', 'Settings for the lint check.'),
        ('.env.example', 'The names of the settings the app reads. It holds no values.'),
    ]),
    ('Checks', 'What keeps the repository true to its records.', [
        ('scripts', 'The checks, the page builders, and the database and invitation commands.'),
        ('tests', 'Tests for the checks and for the app.'),
        ('.github', 'The checks GitHub runs on every change, and the job that publishes these pages.'),
        ('.githooks', 'Runs every check before a commit is made.'),
    ]),
    ('Reading', 'Where a person new to the repository starts.', [
        ('README.md', 'What Fledge is and where it stands.'),
        ('CONTRIBUTING.md', 'How work is done here and what the checks do.'),
        ('SECURITY.md', 'How to report a security problem.'),
        ('LICENSE', 'The MIT license.'),
        ('docs', 'The settings the app needs, and the writing rules.'),
    ]),
    ('Housekeeping', 'Small files that keep editors and git consistent.', [
        ('.editorconfig', 'Spacing and line endings for editors.'),
        ('.gitattributes', 'Line endings for git.'),
        ('.gitignore', 'Files git leaves out, such as installed packages and settings with values.'),
    ]),
]

CSS = '''
.r-links{display:flex;flex-wrap:wrap;gap:0 20px}
.r-feat{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.r-feat li{border:1px solid #d9e0ea;border-radius:8px;background:#fff;padding:10px 16px;display:grid;grid-template-columns:260px minmax(0,1fr);gap:8px 16px;align-items:center}
.r-feat h3{margin:0;font-size:16px;line-height:24px;font-weight:600}
.r-feat h3 a{display:inline-flex;align-items:center;min-height:44px}
.r-now{margin:0;font-size:13px;line-height:20px;color:#475467}
.r-strip{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.r-feat .r-strip li{display:block;border:1px solid #d9e0ea;border-radius:6px;padding:4px 8px;font-size:12px;line-height:16px;color:#475467;background:#fff}
.r-strip b{display:block;font-weight:600;color:#172033}
.r-feat .r-strip li.r-done{border-color:rgba(21,128,61,.35);background:rgba(21,128,61,.1)}
.r-feat .r-strip li.r-here{border:2px solid #172033;padding:3px 7px}
.r-group{margin:24px 0 8px;font-size:18px;line-height:28px;font-weight:600}
.r-group span{display:block;font-size:14px;line-height:20px;font-weight:400;color:#475467}
.r-list{margin:0;border:1px solid #d9e0ea;border-radius:8px;background:#fff}
.r-list>div{display:grid;grid-template-columns:220px minmax(0,1fr);gap:0 16px;padding:0 16px;border-top:1px solid #d9e0ea;align-items:center;min-height:44px}
.r-list>div:first-child{border-top:0}
.r-list dt a{display:inline-flex;align-items:center;min-height:44px}
.r-list dt span{color:#475467;font-weight:600}
.r-list dd{margin:0;padding:8px 0}
.r-list dd a{display:inline-flex;align-items:center;min-height:44px;margin-right:12px}
@media (max-width:760px){.r-feat li{grid-template-columns:1fr}.r-strip{grid-template-columns:repeat(3,minmax(0,1fr))}.r-list>div{grid-template-columns:1fr;padding-bottom:8px}.r-list dd{padding:0}}
'''


def tracked(root):
    out = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=root, capture_output=True, text=True, check=True).stdout
    return [line.strip() for line in out.splitlines() if line.strip() and os.path.exists(os.path.join(root, line.strip()))]


def link(path, is_dir, text=None):
    return '<a href="%s/%s/main/%s">%s</a>' % (GITHUB, 'tree' if is_dir else 'blob', path, html.escape(text or path))


def features_block(root):
    stages = json.load(open(os.path.join(root, '00_Process', 'stages.json'), encoding='utf-8'))['stages']
    feats = json.load(open(os.path.join(root, '00_Process', 'features.json'), encoding='utf-8'))['features']
    order = [s['id'] for s in stages]
    rows = []
    for f in feats:
        at = order.index(f['stage'])
        cells = []
        now = ''
        for i, s in enumerate(stages):
            if i < at:
                cells.append('<li class="r-done"><b>%s</b>Done</li>' % s['name'])
            elif i == at:
                marked = f['steps'].get(s['id'], {})
                n = sum(1 for step in s['steps'] if step['id'] in marked)
                count = '%d of %d steps' % (n, len(s['steps']))
                now = '%s: %s' % (s['name'], count)
                cells.append('<li class="r-here%s" aria-current="step"><b>%s</b>%s</li>' % (' r-done' if n == len(s['steps']) else '', s['name'], count))
            else:
                cells.append('<li><b>%s</b>Not started</li>' % s['name'])
        title = html.escape(f['title'])
        if f.get('design'):
            title = '<a href="%s">%s</a>' % (f['design'], title)
        rows.append('<li><div><h3>%s</h3><p class="r-now">%s</p></div><ol class="r-strip" aria-label="Stages for %s">%s</ol></li>'
                    % (title, now, html.escape(f['title']), ''.join(cells)))
    return '<ul class="r-feat">%s</ul>' % ''.join(rows), len(feats)


def layout_block(root):
    files = tracked(root)
    tops = sorted(set(p.split('/')[0] for p in files))
    dirs = set(p.split('/')[0] for p in files if '/' in p)
    stage_ids = [s['id'] for s in json.load(open(os.path.join(root, '00_Process', 'stages.json'), encoding='utf-8'))['stages']]
    described = [name for _, _, rows in GROUPS for name, _ in rows]
    problems = ['%s is in the repository and has no line in scripts/design/repo_page.py' % t for t in tops if t not in described]
    problems += ['%s has a line in scripts/design/repo_page.py and is not in the repository' % n
                 for n in described if n not in tops and n not in stage_ids]
    problems += ['%s is a stage and has no line in scripts/design/repo_page.py' % s for s in stage_ids if s not in described]
    if problems:
        raise SystemExit('The repository page is out of date:\n  ' + '\n  '.join(problems))
    out = []
    for title, blurb, rows in GROUPS:
        out.append('<h3 class="r-group">%s <span>%s</span></h3><dl class="r-list">' % (title, blurb))
        for name, text in rows:
            if name not in tops:
                out.append('<div><dt><span>%s</span></dt><dd>Not made yet. It is added when the first feature reaches this stage.</dd></div>' % name)
                continue
            extra = ''
            if name in stage_ids and name not in ('00_Process', '01_Design'):
                inside = sorted(p for p in files if p.startswith(name + '/') and not p.endswith('README.md'))
                extra = '<br>' + ''.join(link(p, False, os.path.basename(p)) for p in inside) if inside else ''
            out.append('<div><dt>%s</dt><dd>%s%s</dd></div>' % (link(name, name in dirs), html.escape(text), extra))
        out.append('</dl>')
    return ''.join(out)


def page(root, font):
    feats, n = features_block(root)
    return '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Repository | Fledge design</title>
%s
<link rel="stylesheet" href="design.css">
<style>
%s
</style>
</head>
<body>
<div class="d-wrap">
<p class="d-crumb"><a href="index.html">Design hub</a> / Repository</p>
<div class="d-top">
<div><h1>Repository</h1><p class="d-muted" style="margin:6px 0 0">What is in the repository and where each feature stands. Built from the repository itself.</p></div>
<div class="r-links"><a href="index.html">Design hub</a><a href="../00_Process/index.html">Process</a><a href="%s">Open on GitHub</a></div>
</div>
<h2 class="d-group">Where each feature stands <span class="d-muted">%d features, each moving through six stages in order.</span></h2>
%s
<h2 class="d-group">What is in the repository <span class="d-muted">Each name opens that file or folder on GitHub.</span></h2>
%s
</div>
</body>
</html>
''' % (font, CSS.strip(), GITHUB, n, feats, layout_block(root))
