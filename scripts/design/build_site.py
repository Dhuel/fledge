"""Builds the design pages in 01_Design from the records in 00_Process and the sources beside this file.

    python scripts/design/build_site.py            rebuild 01_Design
    python scripts/design/build_site.py --check    fail if 01_Design does not match what this script builds

The pages are never edited by hand. Change this script, db_design.py, logo_usage.py or a source, then rebuild.
"""
import re, sys, os, tempfile

_HERE = os.path.dirname(os.path.abspath(__file__))
_ROOT = os.path.dirname(os.path.dirname(_HERE))
CHECK = '--check' in sys.argv
REAL_OUT = os.path.join(_ROOT, '01_Design')
src = os.path.join(_HERE, 'sources')
outdir = tempfile.mkdtemp(prefix='fledge-design-') if CHECK else REAL_OUT
WRITTEN = []


def MARK(c):
    return ('<svg viewBox="0 0 64 64" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round" aria-hidden="true">'
            '<path d="M8 36 A24 24 0 0 0 56 36"/><ellipse cx="32" cy="26" rx="10" ry="13" fill="%s" stroke="none"/></svg>' % (c, c))


RINGS = re.compile(r'<svg viewBox="0 0 64 64" fill="none" stroke="#ffffff" stroke-width="5" aria-hidden="true" style="(width: 22px; height: 22px)"><circle.*?</svg>', re.S)


def read(stem):
    return open(os.path.join(src, stem + '.dc.html'), encoding='utf-8').read()


def parts(stem):
    t = read(stem)
    css = re.search(r'<style>(.*?)</style>', t, re.S).group(1)
    body = re.search(r'</helmet>(.*?)</x-dc>', t, re.S).group(1)
    return css, body


def scope(css, cls):
    assert '@' not in css, cls
    rules = []
    for sel, decl in re.findall(r'([^{}]+)\{([^{}]*)\}', css):
        sels = [s.strip() for s in sel.split(',') if s.strip()]
        if sels == ['body']:
            continue
        rules.append(','.join('.%s %s' % (cls, s) for s in sels) + '{' + decl + '}')
    return '\n'.join(rules)


LEADS = {
    'SignIn': ('Sign in', [('Sign in with Google', 'the welcome screen on a first visit, Home on a later visit, or the screen for an account that is not invited')]),
    'Welcome': ('Welcome, starting a household', [('Name your household', 'setup step 1'), ('Not you? Sign out', 'the sign-in screen')]),
    'Invite': ('Welcome, joining a household', [('Continue', 'Home'), ('Not you? Sign out', 'the sign-in screen')]),
    'Refused': ('Not on the invitation list', [('Use another account', 'Google sign-in'), ('Sign out', 'the sign-in screen')]),
    'Unverified': ('Address not confirmed by Google', [('Use another account', 'Google sign-in'), ('Sign out', 'the sign-in screen')]),
    'HomeNew': ('Home on a first visit', [('Name your household', 'setup step 1'), ('Add a saving', 'setup step 2'), ('Set a goal', 'setup step 3'), ('Sign out', 'the sign-in screen')]),
}


def leads_attr(stem):
    name, pairs = LEADS[stem]
    return ' data-screen="%s" data-leads="%s"' % (name, ' | '.join('%s = %s' % pr for pr in pairs))


def leads_rows(stems):
    return record([(LEADS[s][0], ' '.join('<b>%s</b> leads to %s.' % pr for pr in LEADS[s][1])) for s in stems])


def mock(stem, extra=None):
    css, body = parts(stem)
    body = re.sub(r'</?sc-if[^>]*>', '', body)
    body = re.sub(r' onClick="\{\{[^"]*\}\}"', '', body)
    body = re.sub(r' href="[^"]*"', ' href="#"', body)
    body = re.sub(r' id="[^"]*"', '', body)
    body = re.sub(r' for="[^"]*"', '', body)
    body = RINGS.sub(lambda m: '<span style="%s; display: flex">%s</span>' % (m.group(1), MARK('#ffffff')), body)
    body = body.replace('Growth Rings', 'Fledge')
    for a, b in (extra or []):
        assert body.count(a) >= 1, (stem, a)
        body = body.replace(a, b, 1)
    cls = 'mk-' + stem
    return scope(css, cls), '<div class="d-frame %s"%s inert>%s</div>' % (cls, leads_attr(stem), body)


def cards(stem):
    t = parts(stem)[1]
    res = {}
    for ch in t.split('<div class="card">')[1:]:
        name = re.search(r'<h2 class="name">(.*?)</h2>', ch).group(1)
        tag = re.search(r'<p class="tag">(.*?)</p>', ch).group(1)
        tiles = []
        for svg, cap in re.findall(r'<div class="tile">(<svg.*?</svg>)(.*?)</div>', ch, re.S):
            cap = re.sub(r'<[^>]+>', '', cap).strip()
            tiles.append((svg, cap))
        lock = re.search(r'<span class="bt"[^>]*>(<svg.*?</svg>)</span>', ch, re.S)
        if lock:
            lock = lock.group(1)
        else:
            lock = tiles[0][0].replace('#0f766e', '#ffffff').replace('role="img"', 'aria-hidden="true"')
            lock = re.sub(r' aria-label="[^"]*"', '', lock)
        res[name] = (tag, tiles, lock)
    return res


allc = {}
for stem in ('Main', 'Names2', 'Round4', 'Round3'):
    allc.update(cards(stem))

order = ['Accrue', 'Nestwise', 'Fledge', 'Headway', 'Stashwell', 'Cushion', 'Ladder', 'Kept', 'Surplus',
         'Growth Rings', 'Taproot', 'Perennial', 'Tilth', 'Sprig', 'Tendril', 'Acre']
code = {nm: i + 1 for i, nm in enumerate(order)}
picks = ('Fledge',)
find = {
    'Fledge': ('ok', 'No finance product with this name found.'),
    'Growth Rings': ('ok', 'No finance product with this name found.'),
    'Tendril': ('ok', 'None in finance. An energy software company used the name until 2019.'),
    'Stashwell': ('near', 'No exact match, but close to Stash, StashAway and Stashwise, all money apps.'),
    'Sprig': ('near', 'Close to Spriggy, a family money app. Sprig is also a software company outside finance.'),
    'Tilth': ('near', 'One letter from Tilt, a cash advance and credit app. Tilth itself is a garden journal app.'),
    'Headway': ('used', 'Headway Wealth is a UK wealth adviser.'),
    'Taproot': ('used', 'TapRoot Wealth is an Ameriprise advisory team; TapRoot Partners does financial management.'),
    'Cushion': ('used', 'Cushion is a bill pay and budgeting app.'),
    'Ladder': ('used', 'Ladder is a life insurer, and a separate Ladder investing app exists.'),
    'Kept': ('used', 'Several money apps: a bank savings app in Thailand and at least one budget tracker.'),
    'Surplus': ('used', 'Several budgeting and expense apps use it.'),
    'Perennial': ('used', 'An investment platform, an advisory firm and a crypto trading protocol use it.'),
    'Acre': ('used', 'A UK mortgage platform and a US home co-investing company use it.'),
    'Accrue': ('out', 'Used by Accrue Savings and an Accrue wallet app.'),
    'Nestwise': ('out', 'Used by Nestwise Mortgage.'),
}
groups = [
    ('Chosen', ['Fledge'], 'name N3, mark N3B', 'd-done'),
    ('Not chosen: no finance product found', ['Growth Rings', 'Tendril'], '2 names', 'd-park'),
    ('Not chosen: close to an existing money app name', ['Stashwell', 'Sprig', 'Tilth'], '3 names', 'd-park'),
]


def card(nm):
    tag, tiles, lock = allc[nm]
    k = code[nm]
    th = ''.join('<div class="d-tile">%s<span><b>N%d%s</b> %s</span></div>' % (svg, k, 'ABC'[i], re.sub(r'^[A-C][.] ', '', cap)) for i, (svg, cap) in enumerate(tiles))
    pick = '<span class="d-badge d-done">Chosen</span>' if nm in picks else ''
    if nm in picks:
        lock = MARK('#ffffff')
        th = th.replace('<div class="d-tile">', '<div class="d-tile d-chosen">', 2).replace('<div class="d-tile d-chosen">', '<div class="d-tile">', 1)
        th, n = re.subn(r'(<div class="d-tile d-chosen">.*?<span>)', r'\1<b>Chosen.</b> ', th, flags=re.S)
        assert n == 1
    st, txt = find[nm]
    return ('<div class="d-card"><div class="d-cardhead"><span class="d-num">N%d</span><h4>%s</h4>%s</div><p class="d-tag">%s</p>'
            '<div class="d-marks">%s</div><div class="d-lock"><span class="d-bt">%s</span><span class="d-wm">%s</span></div><p class="d-note d-n-%s">%s</p></div>'
            % (k, nm, pick, tag, th, lock, nm, st, txt))


name_html = []
for title, names, why, cls in groups:
    name_html.append('<h3 class="d-h3"><span class="d-badge %s">%s</span> <span class="d-muted">%s</span></h3><div class="d-grid">' % (cls, title, why))
    name_html.extend(card(nm) for nm in names)
    name_html.append('</div>')
OUT = ('Accrue', 'Nestwise', 'Headway', 'Taproot', 'Cushion', 'Ladder', 'Kept', 'Surplus', 'Perennial', 'Acre')
name_html.append('<details class="d-iter"><summary>Ruled out (10), already used in finance: ' + ', '.join(OUT) + '</summary><div class="d-grid" style="padding:0 12px 12px">')
name_html.extend(card(nm) for nm in OUT)
name_html.append('</div></details>')
name_html = '\n'.join(name_html)
name_html = name_html.replace('off-center', 'off-center').replace('Off-center', 'Off-center')
assert sorted(find) == sorted(order)

# color options, lifted from round 3
r3 = parts('Round3')[1]
pal = r3.split('Color options, shown on Accrue</p>')[1]
pal = pal[:pal.rindex('</div>')]
for a, b in (('class="pal"', 'class="d-pal"'), ('class="btn"', 'class="d-btn"'), ('class="sws"', 'class="d-sws"'),
             ('class="bars"', 'class="d-bars"'), ('class="bt"', 'class="d-bt"'), ('class="wm"', 'class="d-wm"')):
    pal = pal.replace(a, b)
pal = re.sub(r'<h3>(\d)\. ', r'<h3><span class="d-num">C\1</span> ', pal)
pal, k = re.subn(r'(<span class="d-bt" style="background: (#[0-9a-f]{6})">)<svg viewBox="0 0 64 64" fill="(#[0-9a-f]{6})".*?</svg>', lambda m: m.group(1) + MARK(m.group(3)), pal, flags=re.S)
assert k == 6, k
assert pal.count('>Accrue<') == 6
pal = pal.replace('>Accrue<', '>Fledge<')
pal = pal.strip()
assert pal.endswith('</div>')
g = '<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px">'
assert pal.count(g) == 1
pal = pal.replace(g, '<div class="d-grid">')
_c4 = pal.split('<div class="d-pal">')[4]
_c4 = '<div class="d-pal">' + _c4.strip()
assert _c4.count('<div') == _c4.count('</div>'), (_c4.count('<div'), _c4.count('</div>'))
assert _c4.count('C4</span> Indigo and violet') == 1 and _c4.endswith('</div>')
MORE = [('C7', 'Deep purple and violet', '#3b0764', '#7c3aed', '#6d28d9', '#ede9fe', '#f9f7fd', '#ddd6ee', '#e4dcf3'),
        ('C8', 'Plum and orchid', '#4a044e', '#a21caf', '#86198f', '#fae8ff', '#fbf7fc', '#e9d5ee', '#eddcf1'),
        ('C9', 'Navy and purple', '#24324a', '#7e22ce', '#7e22ce', '#f3e8ff', '#f6f8fb', '#d9e0ea', '#d9e0ea')]
_extra = ''
for code_, nm_, tile_, btn_, link_, tint_, canvas_, bar_, line_ in MORE:
    b_ = _c4.replace('C4</span> Indigo and violet', code_ + '</span> ' + nm_)
    for a_, n_ in (('#312e81', tile_), ('#4f46e5', btn_), ('#4338ca', link_), ('#e0e7ff', tint_), ('#f7f7fc', canvas_), ('#d4d6e8', bar_), ('#dcdff0', line_)):
        assert a_ in b_, a_
        b_ = b_.replace(a_, '@@' + n_[1:])
    _extra += b_.replace('@@', '#')
pal = pal[:pal.rindex('</div>')] + _extra + '</div>'
_h9 = 'C9</span> Navy and purple</h3>'
assert pal.count(_h9) == 1
pal = pal.replace(_h9, 'C9</span> Navy and purple <span class="d-badge d-done">Chosen</span></h3>')
_i9 = pal.rindex('<div class="d-pal">')
pal = pal[:_i9] + '<div class="d-pal d-palchosen">' + pal[_i9 + len('<div class="d-pal">'):]
_t9 = 'class="d-bt" style="background: #24324a"'
assert pal[_i9:].count(_t9) == 1
pal = pal[:_i9] + pal[_i9:].replace(_t9, 'class="d-bt" style="background: #7e22ce"')
pal = re.sub(r'#[0-9a-f]{6}', lambda m: m.group(0).upper(), pal)
assert pal.count('Open Spending') == 9 and pal.count('Open Goal') == 9
pal = pal.replace('Open Spending', 'Open Savings').replace('Open Goal', 'Open Goals')


def recolor(text):
    for a_, b_ in (('#0f766e', '#7e22ce'), ('#0b5a54', '#6b21a8'), ('rgba(15,118,110', 'rgba(126,34,206'), ('rgba(15, 118, 110', 'rgba(126, 34, 206'), ('#ccfbf1', '#f3e8ff')):
        text = text.replace(a_, b_)
    text = text.replace('width: 40px; height: 40px; border-radius: 8px; background: #24324a', 'width: 40px; height: 40px; border-radius: 8px; background: #7e22ce')
    text = text.replace('.d-bt{width:40px;height:40px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex:none;background:#24324a}', '.d-bt{width:40px;height:40px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex:none;background:#7e22ce}')
    return text

pt = '<span class="d-pt">%d</span>'
css_new, home_new = mock('HomeNew', [
    ('<svg viewBox="0 0 64 64" fill="#ffffff" aria-hidden="true" style="width: 24px; height: 24px"><rect x="8" y="38" width="13" height="20" rx="3" opacity="0.55"/><rect x="26" y="26" width="13" height="32" rx="3" opacity="0.8"/><rect x="44" y="10" width="13" height="48" rx="3"/></svg>', '<span style="width: 24px; height: 24px; display: flex">' + MARK('#ffffff') + '</span>'),
    ('color: #172033">Accrue</span>', 'color: #172033">Fledge</span>'),
    ('>Set up</h2>', '>Set up ' + pt % 1 + '</h2>'),
    ('1. Name your household</p>', '1. Name your household ' + pt % 2 + '</p>'),
    ('Savings<span class="pill">', 'Savings' + pt % 3 + '<span class="pill">'),
    ('>Total saved</h2>', '>Total saved ' + pt % 4 + '</h2>'),
    ('name from Google</span></span>', 'name from Google</span>' + pt % 5 + '</span>'),
])
# Standard 12: each drawing has a caption that names the screens its buttons open.
SAYS = {
    'SignIn': 'The sign-in screen. Sign in with Google opens the welcome screen on a first visit, Home on a later visit, or the screen for an account that is not invited.',
    'Welcome': 'The welcome screen on a first visit. Name your household opens setup step 1, drawn on <a href="2-home-first-visit.html#mockups">Home on a first visit</a>.',
    'Invite': 'For a person joining a household that has a name. Continue opens Home.',
    'Refused': 'For an account that is not invited. Use another account opens Google sign-in, which is a page of Google.',
    'Unverified': 'For an address Google has not confirmed. Sign out opens the sign-in screen.',
}


def said(stem, html):
    return '<figure class="d-fig">%s<figcaption>%s</figcaption></figure>' % (html, SAYS[stem])


css_si, si = mock('SignIn')
si = said('SignIn', si)
SMALL = ('Welcome', 'Invite', 'Refused', 'Unverified')
small = [mock(s) for s in SMALL]
css_small = '\n'.join(c for c, _ in small)
small_html = '<div class="d-strip">' + ''.join(said(s, h) for s, (_, h) in zip(SMALL, small)) + '</div>'


import json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import db_design as db
import logo_usage as logo
import screen_entry as entry
import home_filled as filled
import home_options as opts
import not_found as lost
proc = os.path.join(_ROOT, '00_Process')
feats = {f['id']: f for f in json.load(open(os.path.join(proc, 'features.json'), encoding='utf-8'))['features']}
tpl = open(os.path.join(HERE, 'doc_template.html'), encoding='utf-8').read()
base_css = re.search(r'<style>(.*?)\{\{MOCK_CSS\}\}', tpl, re.S).group(1)
SEC = {m.group(1): m.group(2) for m in re.finditer(r'<details class="d-sec"[^>]*? id="(\w+)">\s*<summary>.*?</summary>\s*<div class="d-body">(.*?)</div>\s*</details>\s*(?=<details class="d-sec"|</div>\s*<script>)', tpl, re.S)}
assert sorted(SEC) == ['d1', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'process'], sorted(SEC)


def hist(k):
    m = re.findall(r'<details class="d-iter"><summary>How this (?:section|document) got here.*?</summary>(<ol>.*?</ol>)</details>', SEC[k], re.S)
    assert len(m) == 1, k
    return m[0]


def grab(k, pat):
    m = re.search(pat, SEC[k], re.S)
    assert m, (k, pat)
    return m.group(0).replace('<h4>', '<h3>').replace('</h4>', '</h3>')


def data_table(fid):
    rows = feats[fid].get('data', [])
    body = ''.join('<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>' % (r['item'], r['use'], r['source'], r['stored']) for r in rows)
    return ('<div class="d-tablebox"><table class="d-data">'
            '<thead><tr><th>Item</th><th>Shown or collected</th><th>Where it comes from</th><th>How it is stored</th></tr></thead><tbody>%s</tbody></table></div>' % body), len(rows)


def blk(title, inner, note='', is_open=True, anchor=''):
    return ('<details class="d-sec"%s%s><summary><h2>%s</h2>%s</summary><div class="d-body">%s</div></details>'
            % (' id="%s"' % anchor if anchor else '', ' open' if is_open else '', title, '<span class="d-muted">%s</span>' % note if note else '', inner))


def record(rows):
    return '<dl class="d-rec">' + ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % r for r in rows) + '</dl>'


def history(k, extra=None, options=''):
    h = hist(k)
    for a, b in (extra or []):
        assert h.count(a) == 1, (k, a)
        h = h.replace(a, b)
    n = h.count('<li>')
    return how(h, '%d version%s, oldest first' % (n, '' if n == 1 else 's'), options)


OPT_HEAD = '<h3 style="margin:16px 0 8px;font-size:16px;line-height:24px;font-weight:600">Options considered</h3>'


def how(ol, note, options=''):
    """The history of a record. Answered questions live here, with their options and the reason."""
    return blk('How it got here', ol + (OPT_HEAD + options if options else ''), note, False)


QGRID = r'<div class="d-grid">\s*<div class="d-q">.*?</div>\s*</div>'
dt_si, n_si = data_table('sign-in')
dt_hf, n_hf = data_table('home-first-visit')
dt_ie, n_ie = data_table('information-entry')
dt_hs, n_hs = data_table('home-set-up')
dt_fl, n_fl = data_table('home-filled')
dt_nf, n_nf = data_table('not-found')
h_proc = hist('process')
h_proc = h_proc.replace('</ol>', '<li>Now: the hub became a short index, and each decision moved to its own page. Feedback: the index should summarize and link, and each decision needs its own record.</li></ol>')
h_proc = h_proc.replace('<li>This page. Each section', '<li>One long page. Each section').replace('<li>Now: design first', '<li>Design first')
h_proc = h_proc.replace('<li>Now: the hub became', '<li>The hub became').replace('</ol>', '<li>Each feature\'s record shows its Design steps, and the standards, access rules and storage notes are written for the features in sprint 001.</li><li>Ten standards for every design were added, drawn from the logo usage guideline.</li><li>The owner approved the standards, and two of their four checks were built.</li><li>All four checks were built. The script that builds these pages lives in the repository.</li><li>The owner added an eleventh standard, no dead-end screens, after a drawn screen led nowhere.</li><li>The eleventh standard has its check, and every drawn screen lists its ways out.</li><li>Now: pictures made only for a review are deleted once seen and answered.</li></ol>')


SPRINT_Q = ('<div class="d-grid">'
                  '<div class="d-q"><h3><span class="d-num">Q7</span>When does sprint 000 start? <span class="d-badge d-done">Decided: a</span></h3><ul><li><b>a.</b> December 19, 2026, the day work began. It ends January 1, 2027.</li><li><b>b.</b> Monday, December 21, 2026. It ends January 3, 2027.</li></ul><p><b>Suggested:</b> a. The setup work already done then counts as part of sprint 000. </p></div>'
                  '<div class="d-q"><h3><span class="d-num">Q8</span>What goes into sprint 000? <span class="d-badge d-done">Decided: neither</span></h3><ul><li><b>a.</b> The draft list on the process page: colors, sign-in mockups, the first-visit Home questions, the entry screens, where code lives, a trademark search and the first commit.</li><li><b>b.</b> A shorter list: brand and process only, with screens left for sprint 001.</li></ul><p><b>Decided:</b> shorter than both. The repository up, a name and colors chosen, and the repository safe with every check passing before it goes public. Screens wait for later sprints.</p></div>'
                  '</div>')

PAGES = [
    dict(k='d1', path='brand/name-and-logo.html', group='Brand', code='D1, D2', title='Name and logo mark',
         status=('Decided', 'd-done'), outcome='Fledge, with the egg in the nest (N3B)', decided='December 19, 2026', css='',
         body=record([
             ('Decision', '<b>Fledge</b> (N3), with <b>the egg in the nest</b> (N3B) as the mark. Decided December 19, 2026.'),
             ('Why this name', 'Fledge was one of three top picks. The other two, Accrue and Nestwise, were already used by finance companies. A web search found no finance product called Fledge.'),
             ('Why this mark', 'The suggested mark was the feather (N3A). The owner chose the egg in the nest instead. It shows preparation: something set aside for later. It also recalls the advice not to put all your eggs in one basket.'),
             ('What depends on it', 'The repository name, the README, and the brand tile on every mockup.'),
             ('What would reopen it', 'A conflict with an existing trademark. No trademark search has been run: the owner chose to go ahead, since the name can change later. Only a web search for same-named finance products has been done.'),
         ]) + blk('Options considered', name_html, '16 names: 1 chosen, 5 not chosen, 10 ruled out')
         + history('d1', [('The mark is applied to every mockup on this page.', 'The mark is applied to every mockup.')])),
    dict(k='d3', path='brand/colors.html', group='Brand', code='D3', title='Colors',
         status=('Decided', 'd-done'), outcome='C9, navy and purple', decided='December 21, 2026', css='',
         body=record([
             ('Decision', '<b>C9, navy and purple.</b> Decided December 21, 2026.'),
             ('Why', 'The first six pairs were followed by a request for something closer to purple, and three purple pairs were added. C9 keeps the navy frame of the current app and changes only the accent, from teal to purple. Purple does not collide with the green, amber and red used for status.'),
             ('The logo', 'The mark is white on a purple tile. Navy stays for text, labels and the frame of each page.'),
             ('Not the first suggestion', 'The first suggestion was C1, navy and teal, because it needed no recoloring.'),
             ('What depends on it', 'Every screen mockup, the logo mark, and the design and process pages. All are now drawn in C9.'),
             ('What would reopen it', 'A color that fails the contrast table below, or a change of name or mark that calls for a different look.'),
         ]) + blk('Standards', '<div class="d-tablebox"><table><thead><tr><th>Pairing</th><th>Measured</th><th>Needs at least</th></tr></thead><tbody>\n<tr><td>White mark on the purple logo tile</td><td class="d-yes" data-contrast="#ffffff,#7e22ce">7.0 to 1</td><td>3 to 1</td></tr>\n<tr><td>White text on a navy label</td><td class="d-yes" data-contrast="#ffffff,#24324a">12.9 to 1</td><td>4.5 to 1</td></tr>\n<tr><td>White text on a purple button</td><td class="d-yes" data-contrast="#ffffff,#7e22ce">7.0 to 1</td><td>4.5 to 1</td></tr>\n<tr><td>Purple link on a white card</td><td class="d-yes" data-contrast="#7e22ce,#ffffff">7.0 to 1</td><td>4.5 to 1</td></tr>\n<tr><td>Purple link on the page background</td><td class="d-yes" data-contrast="#7e22ce,#f6f8fb">6.6 to 1</td><td>4.5 to 1</td></tr>\n<tr><td>Body text on the page background</td><td class="d-yes" data-contrast="#172033,#f6f8fb">15.3 to 1</td><td>4.5 to 1</td></tr>\n<tr><td>Secondary text on a white card</td><td class="d-yes" data-contrast="#667085,#ffffff">5.0 to 1</td><td>4.5 to 1</td></tr>\n<tr><td>Secondary text on the page background</td><td class="d-yes" data-contrast="#667085,#f6f8fb">4.7 to 1</td><td>4.5 to 1</td></tr>\n<tr><td>Green, amber and red status text on white</td><td class="d-yes" data-contrast="#15803d,#ffffff;#b45309,#ffffff;#b42318,#ffffff">5.0, 5.0 and 6.6 to 1</td><td>4.5 to 1</td></tr>\n</tbody></table></div>\n<ul style="margin:0;padding-left:18px">\n<li>Text reaches a contrast of at least 4.5 to 1 against its background. Large headings and the edges of buttons and fields reach at least 3 to 1.</li>\n<li>Purple means an action or a link. It is never used to show status.</li>\n<li>Green, amber and red show status, and each always comes with a word or an icon. Color is never the only signal.</li>\n<li>A new color is measured against this table before it is used.</li>\n</ul>', 'contrast measured for C9')
         + blk('Options considered', '<p style="margin:0">Each option shows the brand tile, a small chart, a button, a link and its four colors.</p>' + pal, '9 color pairs: 1 chosen, 8 not chosen')
         + history('d3', [('</ol>', '<li>Three purple pairs added (C7 to C9), after a request for something closer to purple. All nine pass the contrast standard for text.</li><li>Decided. C9, navy and purple. Every mockup is recolored and the contrast standards are written.</li><li>Now: the logo tile changes from navy to purple, so the mark itself carries the brand color.</li></ol>'), ('<li>Now: six pairs', '<li>Six pairs')])),
    dict(k='logo', path='brand/logo-usage.html', group='Brand', code='D13', title='Logo usage',
         status=('Decided', 'd-done'), outcome='A guideline for drawing, sizing and placing the logo, in seven sections', decided='December 21, 2026', css=logo.CSS,
         body=record([
             ('Decision', '<b>The logo follows this usage guideline.</b> Approved by the owner on December 21, 2026, after each of the seven sections was agreed.'),
             ('Why', 'The mark is chosen, but no record said how to draw it at each size, how much room it needs or which file goes where. Without one, each screen would size it by eye.'),
             ('What it builds on', 'The <a href="../brand/name-and-logo.html">name and logo mark</a> and the <a href="../brand/colors.html">colors</a>. Neither decision is reopened here.'),
             ('What depends on it', 'The icon files the app needs before it can run in a browser, the brand tile on every screen, and the image shown when a link to Fledge is shared.'),
             ('Still to do', 'Redraw the brand tile in every mockup with the centered master, with the mark in a 22 pixel box. Draw and agree a tablet-width mockup. Both are in sprint 001. Export the files in section 3 when the bare app is set up.'),
             ('Not yet confirmed', 'That the iPhone rounds the icon corners itself and fills clear areas with black. Both are tested on a device before that file is made.'),
             ('What would reopen it', 'A change of mark or of colors.'),
         ]) + blk('Outline', logo.outline(), logo.OUTLINE_NOTE)
         + ''.join(blk('%d. %s' % (i + 1, sec[1]), logo.BUILDERS[i](), logo.NOTES[i], True, sec[0]) for i, sec in enumerate(logo.SECTIONS))
         + how('<ol><li>Proposed, with an outline and one drafted section that measured the mark and asked four questions.</li>'
               '<li>The four questions were decided as suggested, so the drawing is centered and small sizes get their own drawing. Sections 2 to 7 are drafted.</li><li>Section 2 approved. On a dark background the reversed tile is used: a white tile with a purple mark.</li><li>Section 3 approved, with a file added for the reversed tile.</li><li>Section 4 approved, with a smaller mark on the adaptive icon. The icon sizes were checked against published guides, which raised one new question.</li><li>Section 5 approved. Section 6 is redrawn with a picture for each measured pairing, as the owner asked.</li><li>Q17 answered. The browser tab file keeps its 48 pixel image.</li><li>Section 7 approved with three additions: the correct logo shown first, and two more mistakes drawn.</li><li>Section 6 approved, with a picture added for the one-color mark. Every section was then settled.</li><li>Now: the design is approved. Answered questions moved out of the sections into this history, so each section shows its result.</li></ol>', '10 versions, oldest first', logo.options())),
    dict(k='f1', path='foundations/database.html', group='Foundations', code='D10', title='Database',
         status=('Decided', 'd-done'), outcome='Hosted Postgres on Neon. 9 tables designed', decided='December 21, 2026', css='',
         body=record([
             ('Decision', '<b>Hosted Postgres, on Neon.</b> Decided December 21, 2026.'),
             ('Why Neon', 'It is free while Fledge is small and then charges only for what is used, with no fixed monthly fee. That suits a site open by invitation. Its free tier sleeps when idle, which slows one visit. The other free option pauses the whole site after a quiet week.'),
             ('Backups', 'The free tier keeps 6 hours of restore history, which is thin for financial records. Fledge runs a scheduled backup of its own from the start.'),
             ('Why', 'Fledge starts by invitation and opens to anyone later, so each household must be kept apart from the first day. Postgres can enforce that inside the database itself. An error in the app then cannot show one household another household\'s records.'),
             ('Where data lives', 'Only in the database. No personal or financial record is kept in the repository.'),
             ('No invented data', 'Fledge never shows made-up figures. The database starts empty and holds only what people enter. Tests may use plain inputs, such as 100 plus 50, because nothing in a test is shown to anyone.'),
             ('Still open', 'Where the backup copies are kept, which is chosen when the specification is written.'),
             ('What depends on it', 'The data model in the sign-in specification, and the storage column of every screen\'s data table.'),
         ]) + blk('Options considered', '<p style="margin:0">Prices and limits were looked up on December 21, 2026. Figures marked as unconfirmed came from sources that disagreed, and are checked on the provider\'s own page before any money is spent.</p><div class="d-tablebox"><table><thead><tr><th>Provider</th><th>Free tier</th><th>Limit of the free tier</th><th>Paid</th><th>Sign-in included</th></tr></thead><tbody><tr><td><b>Neon</b> <span class="d-badge d-done">Chosen</span></td><td>1 GB of storage for each project and 100 compute-hours a month</td><td>Sleeps after 5 minutes idle, so the first visit after a quiet spell is slow</td><td>Pay for use with no monthly minimum: about $0.11 for a compute-hour and $0.35 a month for each GB</td><td>No</td></tr><tr><td><b>Supabase</b></td><td>500 MB database and 2 projects</td><td>Pauses the whole project after a week without activity, and keeps no backups</td><td>$25 a month, with daily backups kept 7 days and no pausing</td><td>Yes, including Google</td></tr><tr><td><b>Prisma Postgres</b></td><td>2 GB of storage and 200,000 operations a month, unconfirmed</td><td>A monthly cap on operations</td><td>Billed through Vercel; price unconfirmed</td><td>No</td></tr></tbody></table></div><p style="margin:0">Sources: <a href="https://neon.com/docs/introduction/plans">Neon plans</a>, <a href="https://neon.com/pricing">Neon pricing</a>, <a href="https://www.jetadmin.io/blog/supabase-pricing-2026-guide-to-plans-limits-and-real-world-costs/">a Supabase pricing guide</a>, and <a href="https://www.prisma.io/blog/prisma-postgres-vs-neon-pricing-2026">Prisma\'s comparison with Neon</a>.</p>', '3 providers: 1 chosen, 2 not chosen')
         + blk('Tables', '<p style="margin:0">Nine tables. The diagram shows how they connect, and the table under it says the same in words.</p>' + db.diagram() + db.tables_html(), '9 tables', True, 'tables')
         + blk('What keeps households apart', db.RULES, '7 rules and one limit')
         + blk('What is kept and what is calculated', db.KEPT, '4 points')
         + blk('Backup', db.BACKUP, 'nightly, kept 30 days')
         + blk('Export and delete', db.DELETE, '4 points')
         + blk('Assumed for now', db.ASSUMED, '2 points')
         + blk('Still to settle', '<ul style="margin:0;padding-left:18px"><li>Where the backup copies are kept. This is chosen when the specification is written.</li></ul>', '1 point')
         + how('<ol><li>Added as a tracked feature, so the choice passes the same Design steps as a screen.</li><li>Hosted Postgres chosen in sprint planning. The rule against invented data and the place data lives are recorded.</li><li>Neon chosen from three providers, with a scheduled backup added as a standard.</li><li>Nine tables drawn, with the rules that keep households apart, what is kept and what is calculated, and the backup.</li><li>Now: three questions answered. A saving counts toward one goal, the administrator sees no other household, and deleting removes records at once. The design is approved.</li></ol>', '5 versions, oldest first', db.QUESTIONS)),
    dict(k='f2', path='foundations/services.html', group='Foundations', code='D11', title='Services',
         status=('Decided', 'd-done'), outcome='Next.js on Vercel, with sign-in by a library inside the app', decided='December 21, 2026', css='',
         body=record([
             ('Decision', '<b>Built with Next.js and hosted on Vercel.</b> Fledge is a website people sign in to. Decided December 21, 2026.'),
             ('Why', 'The private app is built with Next.js, so what was learned there carries over. A single website means nobody installs anything.'),
             ('Where the code lives', 'In the framework\'s usual place. The numbered folders hold each stage\'s records.'),
             ('Built to be repeatable', 'The database tables are created by a versioned script, and the settings sit in one short list. Running a second copy later stays possible.'),
             ('What hosting it takes on', 'Everyone\'s records sit in one database. A privacy notice is published before the first invited person signs in. Every screen\'s design accounts for exporting and deleting a person\'s records.'),
             ('How sign-in is provided', 'By a library inside the app, with sign-in data kept in Fledge\'s own database. Decided December 21, 2026. No second company holds the accounts, and the database and sign-in stay separate choices. A sign-in provider and sign-in bundled with the database were the options not chosen.'),
             ('Sign-in library', 'Better Auth, chosen December 22, 2026, when the sign-in specification was written.'),
             ('Still open', 'Which environments exist.'),
             ('What depends on it', 'The Build stage of every feature.'),
         ]) + blk('Still to settle', '<ul style="margin:0;padding-left:18px"><li>Which environments exist: development, test and live.</li></ul>', '1 point')
         + blk('How it got here', '<ol><li>Added as a tracked feature, so the choice passes the same Design steps as a screen.</li><li>Next.js on Vercel chosen in sprint planning, as a website with no self-hosting for now.</li><li>Sign-in is provided by a library inside the app, after Neon was chosen for the database.</li><li>Better Auth chosen as the sign-in library, when the sign-in specification was written.</li><li>Now: the design is approved. Every Design step is complete.</li></ol>', '4 versions, oldest first', False)),
    dict(k='d6', path='screens/1-sign-in.html', group='Screens', code='D6', title='1. Sign-in screens',
         status=('Decided', 'd-done'), outcome='Sign in with Google only. 4 screens agreed', decided='December 21, 2026', css=css_si + '\n' + css_small,
         body=record([
             ('Decision', '<b>Sign in with Google only.</b> Fledge keeps no password. Decided December 21, 2026.'),
             ('Why', 'An invitation-only site for savings and goals does not need passwords of its own. Google handles lost access and the second sign-in step through each person\'s account.'),
             ('Who can sign in', 'Only people on the invitation list. The owner adds an address and tells the person. Fledge sends no email in the first version.'),
             ('Households', 'A household can have several people. Everyone in it can add and change its savings and goals, and each change is recorded with a name and a date.'),
             ('Two kinds of arrival', 'The first person in a household sees a welcome to Fledge and goes on to name the household. A person who joins later sees a welcome to that household by name, and is not asked to name it.'),
             ('How it is provided', 'By the Better Auth library, inside the app. Sign-in data is kept in Fledge\'s own database. Chosen December 22, 2026.'),
             ('Specification', 'Approved December 22, 2026. It is kept in <a href="https://github.com/Dhuel/fledge/blob/main/02_Specification/sign-in.md">02 Specification</a>, with 34 requirements and 26 tests in words.'),
             ('Added by the specification', 'An address Google has not confirmed is refused. Its screen is the refused screen with two changed lines, drawn last below: what happened, and what to do next. The heading stays the same, so the screen does not reveal whether that address is on the list.'),
             ('Where its data is kept', 'In the people, invitations and household_members tables, drawn on the Database record.'),
             ('What depends on it', 'Home on a first visit, which follows this through every stage.'),
             ('What would reopen it', 'Inviting people who have no Google account, or letting members invite each other, which needs invitation emails.'),
         ]) + blk('Mockups', si + small_html, '4 screens: sign in, first arrival, later arrival, not invited. The fifth drawing is the refused screen for an address Google has not confirmed. A dashed box marks where a real value appears')
         + blk('Ways out of each screen', leads_rows(['SignIn', 'Welcome', 'Invite', 'Refused', 'Unverified']), '5 drawings, each with where its buttons lead', True, 'ways')
         + blk('Data this step uses', dt_si, '%d items' % n_si)
         + history('d6', [('<li>Now: brought back', '<li>Brought back'), ('</ol>', '<li>Narrowed to Google sign-in. The second-step and recover-access screens are retired, and invented names are replaced by labelled boxes.</li><li>The welcome screen is split in two. The first person names the household, so their welcome cannot show a name that does not exist yet.</li><li>The four screens are agreed and the design is approved.</li><li>Now: the specification is approved. It adds a refused screen for an address Google has not confirmed.</li><li>That screen gains a next step, and the "Use another account" button gains side padding on both refused screens.</li></ol>')])),
    dict(k='d4', path='screens/2-home-first-visit.html', group='Screens', code='D4', title='2. Home on a first visit: setup',
         status=('Decided', 'd-done'), outcome='Three setup steps for savings and goals. Simpler screen approved', decided='December 22, 2026', css=css_new + '\n' + entry.CSS + opts.CSS,
         body=record([
             ('Decision', '<b>Three setup steps:</b> name the household, add a first saving, set a first goal. Each step switches on its page. Decided December 21, 2026.'),
             ('First version', 'Savings and goals, plus the settings they need. There is no connection to bank or broker accounts yet. A person types in their own figures.'),
             ('What a saving is', 'A balance the person updates. Fledge keeps every update, so the history builds itself and each figure shows who entered it and when.'),
             ('Savings and goals', 'Several savings can count toward one goal.'),
             ('Who sees this page', 'The first person in a household, who names it in step 1. A person who joins later is not asked to name it, and goes to the filled-in Home if savings and goals already exist.'),
             ('No invented data', 'Fledge never shows made-up figures, and there is no sample household. An empty section stays empty until real figures exist.'),
             ('Where its data is kept', 'In the households, savings and goals tables, drawn on the Database record.'),
             ('What depends on it', 'The entry screens, which are the screens behind its three setup steps.'),
             ('Redrawn', 'The owner approved a simpler drawing of this screen on December 22, 2026, chosen from <a href="home-first-visit-options.html">three options</a>. It replaces the screen agreed the day before, which is kept on that page as option A.'),
         ]) + blk('Mockups', opts.proposed(), '5 drawings and the form a step opens', True, 'mockups')
         + blk('Data this step uses', dt_hf, '%d items' % n_hf)
         + history('d4', [('<li>Now: a first-visit Home.', '<li>A first-visit Home.'), ('</ol>', '<li>Redrawn for savings and goals. The four earlier questions were written for accounts, holdings and spending, and are retired. The sample-data option and the invented household are removed.</li><li>The redrawn screen was agreed and the design approved.</li><li>Now: redrawn again, simpler. The owner chose it from three options, removed the count of steps, the cards under the list and the Next tag, and approved it on December 22, 2026.</li></ol>')])),
    dict(k='d8', path='screens/3-information-entry.html', group='Screens', code='D8', title='3. Entering your information',
         status=('Decided', 'd-done'), outcome='One screen for each setup step, and the forms used after setup', decided='December 21, 2026', css=entry.CSS,
         body=record([
             ('Where it sits', 'Third. Each of the three setup steps on the first-visit Home opens one of these screens.'),
             ('Decision', '<b>One screen for each setup step, and the same forms after setup.</b> Approved by the owner on December 21, 2026, after four rounds of review the same day.'),
             ('The three gaps', 'A saving can now be tied to a goal on its own form and moved later. A goal can be skipped. Each button says what it does: continue during setup, save afterwards.'),
             ('Direction', 'The owner asked for this screen to stay close to the current app.'),
             ('First version', 'A household, a saving and a goal. A person types in their own figures.'),
             ('What depends on it', 'Home once set up, which shows what is entered here.'),
         ]) + blk('Mockups', entry.mockups(), '14 drawings: setup, the forms used after setup, an error and the phone layout', True, 'mockups')
         + blk('The flow, step by step', entry.walk(), 'from sign-in to a set-up Home', True, 'walk')
         + blk('What happens after each step', entry.flow(), 'as answered by the owner', True, 'flow')
         + blk('Navigation on a phone', entry.phone_nav(), 'follows the current app', True, 'phone')
         + blk('Measurements', entry.measurements(), '11 measurements', True, 'measurements')
         + blk('Contrast', entry.contrast(), '10 pairings measured', True, 'contrast')
         + blk('Data this step uses', dt_ie, '%d items' % n_ie)
         + history('d8', [('<li>Now: added', '<li>Added'), ('</ol>', '<li>The list is cut to a household, a saving and a goal, to match the first version.</li><li>Now: three entry screens are drawn, with an error and a phone layout, their measurements and their contrast.</li><li>Now: the three questions are answered. Saving a step opens the next one, and the navigation folds into a menu on a phone, as in the current app.</li><li>Home with every step ticked was drawn, wide and on a phone, after the owner asked to see it. The folded navigation and the phone padding were accepted.</li><li>Now: the owner found that the ticked list was a dead end. Setup now ends on Home once set up, and the whole first visit is walked through step by step.</li><li>The owner accepted the flow, the three side paths, and the tiles and their order.</li><li>Three gaps were closed. A saving picks its goal on its own form, a goal can be skipped, and buttons outside setup say Save.</li><li>Approved by the owner, with a goal made optional. Removing and exporting wait for the Settings, Savings and Goals pages.</li></ol>')], entry.questions())),
    dict(k='d5', path='screens/4-home-set-up.html', group='Screens', code='D5', title='4. Home once set up',
         status=('Decided', 'd-done'), outcome='First state approved: one saving and one goal, or no goal yet', decided='December 21, 2026', css=entry.CSS,
         body=record([
             ('Where it sits', 'Fourth. It is where the third setup step leads, and what a person sees on every visit after.'),
             ('Decision', '<b>Home once set up, in its first state.</b> Approved by the owner on December 21, 2026, with the entry screens. The approval covers one saving and one goal, or no goal yet.'),
             ('Why it was drawn now', 'The owner pointed out that setup ended on a finished list with nothing to do. The end of setup is this screen, so the two are designed as one flow.'),
             ('Close to the current app', 'The current app opens with what to do, then a row of key figures, then its sections. This screen follows that order. Only the layout is followed.'),
             ('Earlier drawing', 'Withdrawn on December 21, 2026. It showed an invented household with invented figures, and Fledge does not show made-up data. The new drawing marks each place a real value appears.'),
             ('Still to draw', 'Home with everything entered has a first drawing on <a href="5-home-filled.html">the next record</a>, which the owner parked until after the first build. The pages for Savings, Goals and Settings are not designed yet.'),
         ]) + blk('Mockups', entry.home_mockups(), '4 drawings: wide, phone, with no goal, and a later visit', True, 'mockups')
         + blk('What a person can do here', entry.home_actions(), 'every action, with where it leads', True, 'actions')
         + blk('Measurements', entry.home_measurements(), '9 measurements', True, 'measurements')
         + blk('Contrast', entry.home_contrast(), '6 pairings measured', True, 'contrast')
         + blk('Data this step uses', dt_hs, '%d items' % n_hs)
         + blk('How it got here', '<ol><li>A filled-in Home drawn with an invented household and invented figures.</li><li>That drawing was withdrawn, and the data list was cut to savings and goals.</li><li>The first state was drawn with the entry screens, after the owner found that setup ended on a dead end.</li><li>The owner accepted the tiles, their order and the filled button. A state with no goal is added, and Open goal became Edit goal so that no button leads to a page that is not drawn.</li><li>Now: approved by the owner in its first state.</li></ol>' + OPT_HEAD + entry.home_questions(), '5 versions, oldest first', False)),
    dict(k='d14', path='screens/5-home-filled.html', group='Screens', code='D14', title='5. Home with everything entered',
         status=('Parked', 'd-park'), outcome='Parked by the owner until after the first build. Three drawings kept', decided='', when='Parked: December 22, 2026', css=entry.CSS + filled.CSS,
         body=record([
             ('Where it sits', 'Fifth. It is the same Home as the fourth screen, later on, when a household has entered everything it can.'),
             ('Why it is drawn now', 'The owner asked on December 22, 2026, to see how Home looks with all its data before anything is built.'),
             ('What can be entered', 'A household name, any number of savings and any number of goals. A saving may count toward one goal or none. A goal may have several savings or none. Nothing else is collected in the first version.'),
             ('Close to the current app', 'What to do first, then a row of key figures, then the sections. Only the layout is followed.'),
             ('Parked', 'The owner looked at the first drawing on December 22, 2026, and set this record aside until after the first build. The owner found what it displays too different from the current app. The drawings are kept as they were. Nothing here is approved.'),
             ('What happens first', 'Sign-in is built, landing on the first-visit Home. That Home is reworked to sit closer to the current app.'),
         ]) + blk('Mockups', filled.mockups(), '3 drawings: wide, phone, and with a note open', True, 'mockups')
         + blk('What this record covers', filled.scope(), 'drawn now, next and later', True, 'scope')
         + blk('What a person can do here', filled.actions(), 'every action, with where it leads', True, 'actions')
         + blk('Measurements', filled.measurements(), '5 measurements', True, 'measurements')
         + blk('Contrast', filled.contrast(), '7 pairings measured', True, 'contrast')
         + blk('Questions, parked', filled.questions(), '3 questions, set aside with the record', False, 'questions')
         + blk('Data this step uses', dt_fl, '%d items' % n_fl)
         + blk('How it got here', '<ol><li>Home once set up was approved in its first state: one saving and one goal, or no goal yet.</li><li>The owner asked to see Home with everything entered before building. The full state was drawn, wide and on a phone, with one note open.</li><li>Now: parked by the owner until after the first build. The remaining states are not drawn.</li></ol>', '3 versions, oldest first', False)),
    dict(k='d16', path='screens/6-not-found.html', group='Screens', code='D16', title='6. An address that leads nowhere',
         status=('Proposed', 'd-park'), outcome='Drawn so that no address is a dead end. It waits for the owner', decided='', when='Drawn: December 27, 2026', css=entry.CSS + lost.CSS,
         body=record([
             ('Where it sits', 'Sixth. It is what a signed-in person sees at an address with no page.'),
             ('Why it is drawn now', 'The review of the first build found that a saving or a goal that does not exist shows a bare page with no way back.'),
             ('What decides it', 'The standing rule that no screen is a dead end. The owner has not yet seen these drawings, and nothing here is approved.'),
             ('What is not built', 'This screen. It gets a specification and a build after the owner approves it.'),
         ]) + blk('Mockups', lost.mockups(), '4 drawings: with and without the navigation, wide and on a phone', True, 'mockups')
         + blk('What this record covers', lost.scope(), 'what it covers and what it leaves out', True, 'scope')
         + blk('What a person can do here', lost.actions(), 'every action, with where it leads', True, 'actions')
         + blk('Measurements', lost.measurements(), '6 measurements', True, 'measurements')
         + blk('Contrast', lost.contrast(), '6 pairings measured', True, 'contrast')
         + blk('Data this step uses', dt_nf, '%d items' % n_nf)
         + blk('How it got here', '<ol><li>The first build left an unknown address to the software underneath, which shows a page with no way back.</li><li>Now: two screens drawn, one inside the app frame and one without it. They wait for the owner.</li></ol>', '2 versions, oldest first', False)),
    dict(k='d15', path='screens/home-first-visit-options.html', group='Screens', code='D15', title='Home on a first visit: options',
         status=('Chosen', 'd-park'), outcome='The owner chose option B with three things removed. It is now the approved first-visit Home', decided='', when='Chosen: December 22, 2026', css=css_new + '\n' + entry.CSS + opts.CSS,
         body=record([
             ('What this is', 'A review page. It holds options for the owner to choose from. Nothing on it is approved, and the approved record is not changed.'),
             ('Why', 'The owner found the first-visit Home "probably ok as is" but lacking beside the current app, in layout, look and what is shown, and asked for options.'),
             ('The approved screen', '<a href="2-home-first-visit.html">Home on a first visit</a> now shows the chosen option. Option A below is the screen as it was before.'),
             ('What followed', 'The chosen option was drawn into the approved record, and the owner approved it on December 22, 2026.'),
         ]) + blk('The options', opts.mockups(home_new), '3 options, each wide and on a phone', True, 'mockups')
         + blk('What each one changes', opts.compare(), '9 points', True, 'compare')
         + blk('Where each button leads', opts.actions(), 'the same three steps in every option', True, 'actions')
         + blk('Measurements', opts.measurements(), '7 measurements', True, 'measurements')
         + blk('Contrast', opts.contrast(), '9 pairings measured', True, 'contrast')
         + blk('The question, answered', opts.question(), 'Q35: option B, with three things removed', False, 'questions')
         + blk('How it got here', '<ol><li>The first-visit Home was approved on December 21, 2026.</li><li>A list of differences from the current app was offered as numbered points.</li><li>The owner asked for drawn options in place of the list. Three were drawn.</li><li>Now: the owner chose B without the count of steps, the two cards under the list and the About card. It was drawn on <a href="2-home-first-visit.html#mockups">the first-visit Home record</a>.</li><li>Now: the owner removed the Next tag as well and approved the screen.</li></ol>', '5 versions, oldest first', False)),
    dict(k='d7', path='process/stages-and-folders.html', group='Process', code='D7', title='Development stages and folders',
         status=('Decided', 'd-done'), outcome='Six stages. Code lives in the framework\'s usual place', decided='December 21, 2026', css='',
         body=record([
             ('Decision', '<b>Six stages:</b> Design, Specification, Build, Review, Release, Learn. Confirmed December 19, 2026.'),
             ('Why', 'Each stage has one clear point at which it is done. Review stays separate because a different agent does it.'),
             ('Where the code lives', 'In the usual place for the framework (Q6, option a). Decided December 21, 2026. Tools work without special setup, and the numbered folders still show the whole process.'),
             ('What depends on it', 'The numbered folders, the step records in 00_Process, and the check that stops a feature skipping a step.'),
         ]) + blk('Where the stages come from', '<p style="margin:0">The stages come from how the first app was built (specify, build, check in layers, approve, release, learn), with Design placed first. <b>00_Process</b> and the folders for Design, Specification, Build and Review exist so far. A stage folder is created when the first feature reaches it.</p>')
         + history('d7', [('<li>Now: the six stages', '<li>The six stages'), ('</ol>', '<li>Now: the code lives in the framework\'s usual place, which settles the last open question here.</li></ol>')], grab('d7', QGRID).replace('Where does the app\'s code live?</h3>', 'Where does the app\'s code live? <span class="d-badge d-done">Decided: a</span></h3>'))),
    dict(k='sprints', path='process/sprints.html', group='Process', code='D9', title='Two-week sprints',
         status=('Decided', 'd-done'), outcome='Sprints of 14 days, numbered from 000. Sprint 000 is closed; sprint 001 starts December 22, 2026', decided='December 19, 2026', css='',
         body=record([
             ('Decision', '<b>Work is planned in two-week sprints, numbered from 000.</b> Decided December 19, 2026.'),
             ('Why', 'Each sprint goes through the full planning process: a plan the owner agrees, the work, a review, and lessons written down.'),
             ('Sprint 000', 'Started December 19, 2026, the day work began. It was planned to January 1, 2027 and closed early on December 21, once all four items were done.'),
             ('Closing early', 'A sprint that finishes its work may close before its 14 days are up. The next sprint starts the day after, so no working day falls outside a sprint. No sprint runs longer than 14 days.'),
             ('What sprint 000 held', 'Getting the repository up, with a name and colors chosen, and making it safe before it went public. All four items were done, and the sprint closed on December 21, 2026 with its review and seven lessons. <a href="https://github.com/Dhuel/fledge/blob/main/00_Process/sprint-000.md">Read the review</a>.'),
             ('What sprint 001 holds', 'Choose the database and how services are built, take sign-in through Specification, and finish the design of the first-visit Home. It also carries two items from sprint 000: moving the script that builds these pages into the repository, and the owner approval of the name and the colors. A logo usage guideline was added on December 21, 2026. It runs December 22, 2026 to January 4, 2027, moved forward from January 2 because sprint 000 closed early. Later sprints are planned one at a time.'),
             ('What depends on it', 'The sprint records in 00_Process and the sprint section of the process page. A check refuses sprints that overlap, skip a number, leave a gap or run longer than 14 days.'),
         ])
         + how('<ol><li>Added. Sprints are 14 days and start at 000, so each one can be planned, reviewed and closed in full.</li><li>Sprint 000 starts December 19, 2026. Its contents were still to be agreed.</li><li>Sprint 000 was cut to the repository, the name and the colors. Sprint 001 was outlined as databases, services and sign-in.</li><li>Sprint 000 closed, with all four items done, its review accepted and its lessons written.</li><li>The first-visit Home joined sign-in as a sprint 001 item.</li><li>A sprint may close early. Sprint 000 ends December 21, and sprint 001 starts December 22 in place of January 2.</li><li>Now: sprint 001 is planned. Sign-in goes as far as an approved specification, the first-visit Home as far as an approved design, and the database and services are tracked as features.</li></ol>', '7 versions, oldest first', SPRINT_Q)),
    dict(k='license', path='process/license.html', group='Process', code='D12', title='License and what stays private',
         status=('Decided', 'd-done'), outcome='MIT license. Specialized functions stay in the private app', decided='December 21, 2026', css='',
         body=record([
             ('Decision', '<b>Fledge is open source under the MIT license.</b> Decided December 21, 2026.'),
             ('Why', 'The owner is glad for people to reuse the work. Until now the repository was public with no license, so nobody had the right to reuse it.'),
             ('What it allows', 'Anyone may use, copy, change and share the code and the design records, including for sale, as long as the copyright notice and the license text stay with them. It comes with no warranty.'),
             ('What it does not cover', 'The Fledge name and the logo mark. No trademark search has been run on the name, so the license gives no right to use either.'),
             ('What stays private', 'Specialized functions stay in the private app that Fledge grew from. If Fledge needs their results, it calls them through an interface backed by a private database. Their code is not added to this repository.'),
             ('What depends on it', 'The LICENSE file, the license section of the README, the contributing guide and the license field in package.json.'),
             ('What would reopen it', 'A wish for an explicit patent grant, which the Apache 2.0 license gives. A license cannot be taken back for versions already released under it, so a change would apply to later versions only.'),
         ]) + blk('Options considered', '<ul style="margin:0;padding-left:18px">'
                  '<li><b>MIT.</b> Chosen. The shortest permissive license: reuse is allowed if the notice is kept.</li>'
                  '<li><b>Apache 2.0.</b> Also permissive, with an explicit patent grant and a rule that changed files are marked. Longer.</li>'
                  '<li><b>No license.</b> The position until now. People could view and fork the repository and nothing more.</li>'
                  '</ul>')
         + blk('How it got here', '<ol><li>The repository went public with no license, and the README said Fledge was not open source.</li><li>Now: MIT, with the name and the mark kept outside the license.</li></ol>', '2 versions, oldest first', False)),
    dict(k='process', path='process/working-rules.html', group='Process', code='', title='How design work is done',
         status=('In use', 'd-info'), outcome='One hub, one page per decision', decided='December 19, 2026', css='',
         body=blk('Rules', '<ul style="margin:0;padding-left:18px">'
                  '<li>One hub and one page per decision. The hub summarizes and links; it holds no options itself.</li>'
                  '<li>New options are added to that decision\'s page, never as a separate page.</li>'
                  '<li>Each page records the decision, the reason, what depends on it and what would reopen it.</li>'
                  '<li>Each question comes with its options, what each changes, and a suggested answer.</li>'
                  '<li>A question is shown only while it is open. Once it is answered, the section states the result. The question moves, with its options and the reason, to How it got here.</li>'
                  '<li>Screens start from the current app and use as little text as they can.</li>'
                  '<li>Nothing is removed. Earlier versions are listed at the foot of each page.</li>'
                  '<li>A picture made only for a review is deleted once it has been seen and answered. The drawings on a record are part of the record, and stay.</li>'
                  '<li>Nothing is built until its decision is recorded.</li>'
                  '<li>Design first. Before an item is built, it also lists the standards it must meet, who may see and change it, and how its data is stored.</li>'
                  '</ul>')
         + blk('Standards for every design', '<p style="margin:0 0 8px">Twelve standards. Ten were set after the <a href="../brand/logo-usage.html">logo usage</a> guideline was reviewed. That page is the worked example of each one, and the owner approved their wording on December 21, 2026. The owner added the eleventh the same day and approved it with its check. The twelfth was added on December 22, 2026.</p>'
               + record([
                   ('1. Measure it', 'Give every size in pixels and as a proportion. State the margins, the padding and the clear space.'),
                   ('2. Show it', 'Every rule and every measurement has a picture of the real thing in its real setting. Text alone is not enough.'),
                   ('3. Name every file', 'Give its type, its pixel size, its background and where it is used, with the reason for the type.'),
                   ('4. Show the options', 'Record what was considered and why one was chosen.'),
                   ('5. Show correct use beside misuse', 'The right version comes first, so each mistake can be compared with it.'),
                   ('6. Measure contrast', 'Work it out for every pairing from its two colors, and write whether it passes or fails in words.'),
                   ('7. Check claims', 'Check each claim about a platform against published guidance. Mark anything that is not confirmed as not confirmed.'),
                   ('8. Check both widths', 'Open every page at desktop width and at phone width before it is shown.'),
                   ('9. As much detail as clarity needs', 'Add detail where it answers a question a reader would ask. Leave out the rest.'),
                   ('10. Show results, not answered questions', 'A question shows only while it is open. Once it is answered, the section states the result. The question moves, with its options and the reason, to How it got here. The owner set this one separately, the same day.'),
                   ('11. No dead-end screens', 'Every screen has a reason for the person to be there, something to do and a way out. A flow is walked from end to end, from the person\'s side, before any screen in it is shown for approval. Set by the owner on December 21, 2026: "dont have dead end screens".'),
                   ('12. Every button shows where it goes', 'A drawing whose button opens another screen shows that screen beside it, or names it in the caption. Approved by the owner on December 22, 2026, after two drawings left it unclear how a person carries on.'),
                   ('Source', 'Set by the owner on December 21, 2026. The owner asked for future designs to follow the principles of that guideline: "we want to try to be as clear and detailed as needed to show professionalism".'),
                   ('What stays the same', 'The owner still approves each design before it counts as done.'),
               ])
               + '<h3 style="margin:16px 0 8px;font-size:16px;line-height:24px;font-weight:600">Checks for these standards</h3>'
               '<p style="margin:0 0 8px">The owner asked for five checks, and a sixth came with the twelfth standard. All six are built. Five run before every commit and again on GitHub, and one is a step in the stage gate.</p>'
               + record([
                   ('Described drawings', 'Every drawing on a design page has a text description.'),
                   ('Contrast', 'Every stated contrast figure is recalculated from its two colors and must match.'),
                   ('Two widths', 'Every design page is opened at desktop width and at phone width, and must not scroll sideways.'),
                   ('A Design step', 'A feature cannot leave Design until its page is recorded as checked at desktop and phone widths.'),
                   ('What the first run found', 'The process page scrolled sideways on a phone. It was fixed the same day.'),
                   ('Ways out', 'Every drawn screen lists at least one action and where it leads. This is the check for standard 11.'),
                   ('Where buttons go', 'Every screen a button opens is drawn on the same page or named in a caption on it. This is the check for standard 12.'),
                   ('What its first run found', 'Four records drawn before the standard do not name every screen their buttons open: sign-in, entering your information, Home once set up and the parked Home. Each was given captions that name those screens on December 22, 2026, and the list is now empty. The check fails if a page joins it.'),
               ]), '12 standards', True, 'standards')
         + blk('How it got here', h_proc, '11 versions, oldest first', False)),
]

_sp = json.load(open(os.path.join(proc, 'sprints.json'), encoding='utf-8'))
FEAT = {'f1': 'database', 'f2': 'services', 'd1': 'name-and-logo', 'd3': 'colors', 'logo': 'logo-usage', 'd6': 'sign-in', 'd4': 'home-first-visit', 'd8': 'information-entry', 'd5': 'home-set-up', 'd14': 'home-filled', 'd16': 'not-found'}
_ST = {'planning': 'planning', 'active': 'in progress', 'closed': 'closed'}


def sprint_label(k):
    if k not in FEAT:
        return ''
    hit = [s for s in _sp['sprints'] if any(i.get('feature') == FEAT[k] for i in s.get('items', []))]
    return 'Sprint %s, %s' % (hit[-1]['id'], _ST[hit[-1]['status']]) if hit else 'Not in a sprint yet'


_stages = json.load(open(os.path.join(proc, 'stages.json'), encoding='utf-8'))['stages']


def steps_block(k):
    if k not in FEAT:
        return ''
    f = feats[FEAT[k]]
    st = next(s for s in _stages if s['id'] == f['stage'])
    recs = f.get('steps', {}).get(st['id'], {})
    rows, open_n = [], 0
    for s in st['steps']:
        r = recs.get(s['id'], {})
        if r.get('done'):
            cell = '<td class="d-yes">Done %s</td><td>%s</td>' % (r['done'], r.get('note', ''))
        elif r.get('notNeeded'):
            cell = '<td class="d-na">Not needed</td><td>%s</td>' % r['notNeeded']
        else:
            open_n += 1
            cell = '<td class="d-no">Open</td><td>%s</td>' % r.get('note', '')
        rows.append('<tr><td>%s</td>%s</tr>' % (s['label'], cell))
    note = 'all complete' if open_n == 0 else '%d open' % open_n
    table = '<div class="d-tablebox"><table><thead><tr><th>Step</th><th>State</th><th>Note</th></tr></thead><tbody>%s</tbody></table></div>' % ''.join(rows)
    lead = '<p style="margin:0">A feature leaves %s only when every step here is done or marked not needed. The owner approval is the last one.</p>' % st['id'].replace('_', ' ')
    return blk('Steps to finish %s' % st['id'].split('_', 1)[1], lead + table, note, True, 'steps') + standards_block(k)


SCREEN_STD = ['Text reaches a contrast of at least 4.5 to 1, and color is never the only signal. The measured values are on the Colors record.',
              'Every button and link is at least 44 pixels tall, and no text is smaller than 12 pixels.',
              'Nothing shown is invented. An empty section stays empty until a real value exists.',
              'Every figure shows where it came from: who entered it and when.',
              'The design accounts for exporting and deleting a person\'s records.']
STDS = {
    'f1': ['No personal or financial record is kept in the repository.',
           'Each household\'s rows are kept apart by rules inside the database, not only by the app.',
           'The database starts empty. Nothing in it is invented.',
           'Every change records who made it and when.',
           'A person\'s records can be exported and deleted.',
           'Tables are created by a versioned script, so the database can be rebuilt the same way each time.',
           'A scheduled backup runs outside the provider, and a restore from it is tested.'],
    'f2': ['Secrets and settings are never kept in the repository.',
           'Every change passes the tests, the wording check and the secret scan before it is merged.',
           'A privacy notice is published before the first invited person signs in.',
           'The settings a running copy needs sit in one short list.'],
    'd6': ['Fledge keeps no password. Sign-in is handled by Google.',
           'Only an address on the invitation list can sign in. A refused sign-in is recorded.',
           'A person sees only the households they belong to.',
           'The page for someone who is not invited says why, and what to do next.'] + SCREEN_STD[:3],
    'd8': entry.STANDARDS,
    'd5': entry.HOME_STANDARDS,
    'd14': filled.STANDARDS,
    'd16': lost.STANDARDS,
    'd4': ['The current step has the only filled button, and a thicker outline.',
           'Explanation sits behind a "?" that opens on tap, on Enter or Space, and on hover.',
           'A drawing shows the form each step opens.',
           'A page is switched on only when its own step is done.'] + SCREEN_STD,
}


def standards_block(k):
    if k not in STDS:
        return ''
    items = ''.join('<li>%s</li>' % s for s in STDS[k])
    return blk('Standards it must meet', '<ul style="margin:0;padding-left:18px">%s</ul>' % items, ('%d standards' if k in ('d8', 'd5', 'd14', 'd16') else '%d standards, from the planning decisions') % len(STDS[k]), True, 'standards')


def sprint_badge(k):
    s = sprint_label(k)
    return '<span class="d-badge d-park">%s</span>' % s if s else ''


FONT = '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">'
EXTRA_CSS = '''
.d-crumb{margin:0 0 12px;font-size:13px}
@media (max-width:760px){#steps table{min-width:0}#steps td,#steps th{padding-left:8px;padding-right:8px}}
.d-rec{margin:0;border:1px solid #d9e0ea;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05)}
.d-rec>div{display:grid;grid-template-columns:200px minmax(0,1fr);gap:4px 16px;padding:10px 16px;border-top:1px solid #d9e0ea}
.d-rec>div:first-child{border-top:0}
.d-rec dt{font-size:12px;line-height:20px;text-transform:uppercase;color:#667085;font-weight:600}
.d-rec dd{margin:0}
@media (max-width:640px){.d-rec>div{grid-template-columns:1fr}}
.d-group{margin:24px 0 8px;font-size:18px;line-height:28px;font-weight:600}
.d-hub{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
.d-hubcard{border:1px solid #d9e0ea;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05);padding:14px 16px;display:flex;flex-direction:column;gap:6px;color:#172033;text-decoration:none;font-weight:400}
.d-wrap a.d-hubcard{color:#172033;font-weight:400}
.d-hubcard:hover{border-color:#0f766e}
.d-hubcard h3{margin:0;font-size:16px;line-height:24px;font-weight:600}
.d-hubcard .d-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.d-hubcard .d-go{margin-top:auto;color:#0f766e;font-weight:600;font-size:13px}
.d-pager{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:24px}
.d-events{margin:0;padding-left:20px}
.d-events li{margin-top:4px}
.d-sec:target{border-color:#b45309;box-shadow:0 0 0 2px #b45309}
.d-sec{scroll-margin-top:12px}
.d-scroll{max-height:220px;overflow-y:auto}
.d-scroll:focus-visible{outline:2px solid #2563eb;outline-offset:-2px}
.d-palchosen{outline:2px solid #15803d}
.d-tile{font-size:12px;line-height:16px}
.d-pt{font-size:12px}
.d-crumb a,.d-pager a,.d-top a,.d-need a{display:inline-flex;align-items:center;min-height:44px}
.d-crumb{margin:0}
.d-group .d-muted{display:block}
.d-q h3{margin:0 0 6px;font-size:14px;line-height:20px;font-weight:600;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.d-need{border:1px solid rgba(180,83,9,.35);background:rgba(180,83,9,.06);border-radius:8px;padding:12px 16px;margin:0 0 24px}
.d-need h2{margin:0 0 4px;font-size:18px;line-height:28px;font-weight:600}
.d-need ul{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:0 24px}
.d-need li{display:flex;flex-direction:column}
'''


def write(rel, text):
    p = os.path.join(outdir, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    assert '{{' not in text, rel
    text = recolor(text)
    open(p, 'w', encoding='utf-8', newline='\n').write(text)
    WRITTEN.append(rel)
    if not CHECK:
        print(rel, len(text))


write('design.css', '/* Shared styles for the design hub and its pages. */\n' + base_css.strip() + '\n' + EXTRA_CSS.strip() + '\n')

for i, p in enumerate(PAGES):
    prev = PAGES[i - 1] if i else None
    nxt = PAGES[i + 1] if i + 1 < len(PAGES) else None
    up = '../'
    link = lambda q: up + q['path']
    pager = '<div class="d-pager"><span>%s</span><span>%s</span></div>' % (
        '<a href="%s">Previous: %s</a>' % (link(prev), prev['title']) if prev else '',
        '<a href="%s">Next: %s</a>' % (link(nxt), nxt['title']) if nxt else '')
    codes = ''.join('<span class="d-num">%s</span> ' % c.strip() for c in p['code'].split(',') if c.strip())
    page = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%s | Fledge design</title>
%s
<link rel="stylesheet" href="../design.css">
<style>
%s
</style>
</head>
<body>
<div class="d-wrap">
<p class="d-crumb"><a href="../index.html">Design hub</a> / %s</p>
<div class="d-top">
<div><h1>%s</h1><p class="d-muted" style="margin:6px 0 0">%s<span class="d-badge %s">%s</span> %s %s</p></div>
</div>
%s
%s
</div>
</body>
</html>
''' % (p['title'], FONT, p['css'], p['group'], p['title'], codes, p['status'][1], p['status'][0], sprint_badge(p['k']), p['outcome'], p['body'].replace('</dl>', '</dl>' + steps_block(p['k']), 1) if steps_block(p['k']) else p['body'], pager)
    write(p['path'], page)

groups = [('Brand', 'What the product is called and how it looks.'),
          ('Foundations', 'What the app runs on: hosted Postgres on Neon, and Next.js on Vercel.'),
          ('Screens', 'In the order a person meets them. Each follows the one before it through every stage. Sign-in and the first-visit Home are in sprint 001.'),
          ('Process', 'How the work is organized.')]
hub = []
for g, blurb in groups:
    hub.append('<h2 class="d-group">%s <span class="d-muted">%s</span></h2><div class="d-hub">' % (g, blurb))
    for p in PAGES:
        if p['group'] != g:
            continue
        codes = ''.join('<span class="d-num">%s</span>' % c.strip() for c in p['code'].split(',') if c.strip())
        hub.append('<a class="d-hubcard" href="%s"><span class="d-row">%s<span class="d-badge %s">%s</span>%s</span><h3>%s</h3><span>%s</span><span class="d-muted">%s</span><span class="d-go">Open the record</span></a>'
                   % (p['path'], codes, p['status'][1], p['status'][0], sprint_badge(p['k']), p['title'], p['outcome'], p.get('when') or 'Decided: ' + p['decided']))
    hub.append('</div>')
n_dec = sum(1 for p in PAGES if p['status'][1] == 'd-done')
index = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fledge design hub</title>
<meta name="claude:search" content="The hub for the public app's UI and UX decisions. It summarizes each design decision with its status and outcome, grouped into brand, screens and process, and links to one record page per decision. Each record holds the mockups, the options considered, the reason for the choice and how it changed. Also called a design decision log.">
%s
<link rel="stylesheet" href="design.css">
</head>
<body>
<div class="d-wrap">
<div class="d-top">
<div><h1>Fledge design hub</h1><p class="d-muted" style="margin:4px 0 0">A summary of every design decision. Each card opens its full record: mockups, options, the reason, and how it changed. Last changed December 26, 2026.</p></div>
<div style="display:flex;flex-wrap:wrap;gap:0 20px"><a href="../00_Process/index.html">Process: where every feature stands</a><a href="repository.html">Repository: what is in it</a><a href="gallery.html">Gallery: each built screen beside its drawing</a></div>
</div>
<div class="d-need"><h2>Waiting on a decision</h2><p style="margin:0">The specification for <a href="screens/4-home-set-up.html">Home once set up</a> is approved. It is built with setup steps 2 and 3. The owner approved that build on December 27, 2026, and it is not live. The <a href="screens/1-sign-in.html">sign-in</a> build is approved and is not live. Hosting, the database tables and the Google credentials each wait for the owner. The specification for <a href="screens/3-information-entry.html">Entering your information</a> is approved, and its forms are built together with <a href="screens/4-home-set-up.html">Home once set up</a>. <a href="https://github.com/Dhuel/fledge/blob/main/02_Specification/information-entry.md">Read the specification</a>. The first-visit <a href="screens/2-home-first-visit.html">Home</a> and naming the household are built and approved, and are not live. <a href="screens/5-home-filled.html">Home with everything entered</a> is parked.</p></div>
<details class="d-sec" open style="margin-top:0"><summary><h2>What has happened so far</h2><span class="d-muted">@@EVENTS@@ events, oldest first</span></summary><div class="d-body d-scroll" tabindex="0" role="region" aria-label="What has happened so far"><ol class="d-events">
<li><b>Name chosen: Fledge.</b> 16 names were considered and 10 were ruled out because finance companies already use them.</li>
<li><b>Mark chosen: the egg in the nest.</b> It was picked over the suggested feather because it shows something set aside for later.</li>
<li><b>Look matched to the current app.</b> A first green look was dropped.</li>
<li><b>Colors chosen: navy and purple.</b> Nine pairs were considered. The navy stays and purple replaces teal.</li>
<li><b>Screens put in order.</b> Sign-in, Home on a first visit, entering your information, then Home once set up.</li>
<li><b>Six stages confirmed.</b> A feature marks every step complete before it moves on.</li>
<li><b>Two-week sprints set.</b> They are numbered from 000, and sprint 000 covered the repository, the name and the colors.</li>
<li><b>Sprint 000 closed.</b> All four items were done, and its review and lessons are written.</li>
<li><b>Sprint 001 moved forward.</b> It starts December 22, 2026, the day after sprint 000 closed early.</li>
<li><b>Sprint 001 planned.</b> Database and services choices, sign-in through Specification, and the first-visit Home through Design.</li>
<li><b>First version set: savings and goals.</b> People type in their own figures. Fledge never shows invented data.</li>
<li><b>Foundations chosen.</b> Hosted Postgres on Neon, Next.js on Vercel, and sign-in with Google only, through a library inside the app.</li>
<li><b>Name and colors approved.</b> Both have finished every Design step.</li>
<li><b>Services design approved.</b> It has finished every Design step.</li>
<li><b>Sign-in and first-visit Home screens agreed.</b> Five redrawn screens in all.</li>
<li><b>Database tables designed.</b> Nine tables, with rules in the database that keep each household apart.</li>
<li><b>Database, sign-in and first-visit Home approved.</b> Six of eight features have finished Design.</li>
<li><b>Sprint 001 plan agreed.</b> Access rules and standards are recorded for the database, services, sign-in and the first-visit Home.</li>
<li><b>License chosen: MIT.</b> Fledge is open source. The name and the logo mark stay outside the license.</li>
<li><b>Logo construction decided.</b> The drawing is centered in its grid, the tile keeps its proportions, and sizes under 24 pixels get their own drawing.</li>
<li><b>Logo usage joined sprint 001.</b> It is tracked as its own feature, with the name and logo mark left as approved.</li>
<li><b>Logo usage approved.</b> Seven sections, each agreed in turn. Seven of nine features have finished Design.</li>
<li><b>Standards set for every design.</b> Measured, shown in pictures, checked against published guidance and at two screen widths. Four checks enforce them.</li>
<li><b>Entry screens drawn.</b> A household, a saving and a goal each get a screen, with measurements and contrast. Its three questions were answered the same day.</li>
<li><b>Home once set up drawn.</b> Setup now ends on a Home that shows what was entered and what to do next, after the owner found the first ending led nowhere.</li>
<li><b>Entering your information and Home once set up approved.</b> All four screens of the first visit are now designed, from sign-in to a set-up Home. Nine of nine features have finished Design.</li>
<li><b>Build script moved into the repository.</b> The pages are built by a script in the scripts folder, and a check stops a page being edited by hand.</li>
<li><b>Bare app built and merged.</b> One page in Next.js that passes every check, on December 22, 2026.</li>
<li><b>Sign-in specification approved.</b> Better Auth chosen, with 33 requirements and 25 tests in words.</li>
<li><b>Home with everything entered drawn, then parked.</b> The owner asked to see it before building, looked at the first drawing, and set it aside until after the first build.</li>
<li><b>Sign-in build cleared to start.</b> It lands on the first-visit Home, which is reworked to sit closer to the current app.</li>
<li><b>Sign-in built and merged.</b> Built to its specification, tests first, with 26 acceptance tests passing against a stand-in for Google. It is not live: no hosted copy exists yet.</li>
<li><b>Simpler first-visit Home approved.</b> Chosen from three drawn options: a title, the setup heading with a "?", and three numbered steps.</li>
<li><b>Sign-in made public.</b> The code, its database script and its tests are on GitHub, and every check passes there.</li>
<li><b>Repository page added.</b> It shows what is in the repository and where each feature stands, and it is built from the repository itself.</li>
<li><b>First-visit Home specification written.</b> It covers Home and naming the household, with 48 requirements and 35 tests in words. It waits for the owner.</li>
<li><b>First-visit Home specification approved.</b> Home and step 1 are built first, and a household name is at most 60 characters.</li>
<li><b>Older design pages name where every button goes.</b> The waiting list of the twelfth standard is empty.</li>
<li><b>Entering your information specification drafted.</b> It covers the forms behind steps 2 and 3 and what ends setup, with 67 requirements and 49 tests in words. It waits for the owner.</li>
<li><b>Home and step 1 built and merged.</b> The first-visit Home and naming the household pass all 35 acceptance tests. The owner kept the working answers of the build.</li>
<li><b>Entering your information specification approved.</b> The owner answered its five questions. The forms are built together with Home once set up, and no page stands in for it.</li>
<li><b>Sign-in build approved.</b> All five built screens were checked against their drawings at 1440 and 390 pixels, and the owner approved the build. It is not live.</li>
<li><b>Gallery added.</b> Each built screen is pictured beside its drawing at 1440 and 390 pixels, with a list of what is the same and what differs.</li>
<li><b>First-visit Home build approved.</b> Its six built screens match their drawings in the gallery, and the owner approved the build. It is not live.</li>
<li><b>Home once set up specification drafted.</b> It covers Home after setup and the five forms reached from it, with 106 requirements and 69 tests in words. The owner answered its six questions and approved it on December 26, 2026.</li>
<li><b>Setup steps 2 and 3, Home once set up and its five forms built.</b> Built on December 27, 2026, from the two approved specifications. The gallery compares 25 screens with their drawings.</li>
</ol></div></details>
%s
</div>
</body>
</html>
''' % (FONT, '\n'.join(hub))
index = index.replace('@@EVENTS@@', str(index.split('<ol class="d-events">')[1].split('</ol>')[0].count('<li>')))
write('index.html', index)

import repo_page
write('repository.html', repo_page.page(_ROOT, FONT))

import gallery_page
write('gallery.html', gallery_page.page(_ROOT, FONT))

if CHECK:
    import shutil
    problems = []
    for rel in WRITTEN:
        real = os.path.join(REAL_OUT, rel)
        built = open(os.path.join(outdir, rel), encoding='utf-8').read()
        if not os.path.exists(real):
            problems.append('%s is missing' % rel)
        elif open(real, encoding='utf-8', newline='').read().replace('\r\n', '\n') != built:
            problems.append('%s does not match what the script builds' % rel)
    known = set(w.replace('\\', '/') for w in WRITTEN)
    for base, _, names in os.walk(REAL_OUT):
        for name in names:
            rel = os.path.relpath(os.path.join(base, name), REAL_OUT).replace('\\', '/')
            if name.endswith(('.html', '.css')) and rel not in known:
                problems.append('%s is not built by the script' % rel)
    shutil.rmtree(outdir, ignore_errors=True)
    if problems:
        for line in problems:
            print('01_Design/' + line, file=sys.stderr)
        print('Design pages are out of date. Run: npm run build:design', file=sys.stderr)
        sys.exit(1)
    print('Design pages match the build script: %d file(s).' % len(WRITTEN))
