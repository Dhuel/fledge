# Builds the blocks for screen 3, "Entering your information", and screen 4, "Home once set up".
# The two are designed as one flow: every screen has a way in, something to do and a way out.
# Nothing on a drawing is invented: a dashed box marks where a real value appears, and fields are drawn empty.
import logo_usage as logo

NAVY, PURPLE, WHITE, PAGE, TEXT, MUTED, LINE = '#24324a', '#7e22ce', '#ffffff', '#f6f8fb', '#172033', '#667085', '#d9e0ea'
RED, BLUE, GREEN = '#b42318', '#2563eb', '#15803d'
FIELD_EDGE = MUTED                              # a field's edge must reach 3 to 1 against the card

# Sizes, in pixels. Every drawing and every stated measurement reads from these.
CARD_MAX, CARD_PAD = 480, 24
FIELD_H, FIELD_PAD, FIELD_RADIUS = 44, 12, 6
LABEL_PX, LABEL_LINE, HINT_PX, HINT_LINE = 14, 20, 12, 20
GAP_FIELDS, GAP_LABEL, GAP_BUTTONS = 16, 4, 12
PAGE_PAD_WIDE, PAGE_PAD_PHONE = 32, 16
NAV_W = 256
FOLD_AT = 1024                                  # below this width the navigation folds into a menu button
TOP_PAD = 12
Q_BOX, Q_DOT = 44, 20                            # the area a finger or a key reaches, and the circle that is drawn
ANSWERED = 'December 21, 2026'
TITLE_PX, TITLE_LINE = 24, 32

CSS = '''
.mk-entry{font-family:Inter,ui-sans-serif,system-ui,sans-serif;color:%(text)s;background:%(page)s;display:flex;flex-wrap:wrap;align-items:stretch}
.mk-entry *{box-sizing:border-box}
.mk-entry .side{flex:1 0 %(nav)dpx;max-width:100%%;background:#fff;border-right:1px solid %(line)s;padding:20px 16px;display:flex;flex-direction:column;gap:24px}
.mk-entry .nav{display:flex;align-items:center;min-height:%(fh)dpx;padding:0 12px;border-radius:6px;font-size:14px;font-weight:600;color:%(muted)s}
.mk-entry .nav.on{background:#f1f5f9;color:%(text)s}
.mk-entry .main{flex:999 1 320px;min-width:0;display:flex;flex-direction:column}
.mk-entry .bar{background:#fff;border-bottom:1px solid %(line)s;padding:12px %(padw)dpx;display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:12px;font-size:14px;font-weight:600}
.mk-entry .body{padding:24px %(padw)dpx 40px;display:flex;flex-direction:column;gap:16px}
.mk-entry .crumb{margin:0;font-size:12px;line-height:20px;color:%(muted)s}
.mk-entry h3.t{margin:0;font-size:%(title)dpx;line-height:%(titlel)dpx;font-weight:600}
.mk-entry .card{width:100%%;max-width:%(cardmax)dpx;background:#fff;border:1px solid %(line)s;border-radius:8px;box-shadow:0 1px 2px rgba(0,0,0,.05);padding:%(cardpad)dpx;display:flex;flex-direction:column;gap:%(gapf)dpx}
.mk-entry .f{display:flex;flex-direction:column;gap:%(gapl)dpx}
.mk-entry .l{font-size:%(label)dpx;line-height:%(labell)dpx;font-weight:600}
.mk-entry .in{min-height:%(fh)dpx;border:1px solid %(edge)s;border-radius:%(fr)dpx;background:#fff;padding:0 %(fp)dpx;display:flex;align-items:center;gap:8px;font-size:14px;color:%(muted)s}
.mk-entry .in.err{border:2px solid %(red)s}
.mk-entry .in .pre{font-weight:600;color:%(text)s}
.mk-entry .in svg{width:16px;height:16px;margin-left:auto;flex:none}
.mk-entry .h{font-size:%(hint)dpx;line-height:%(hintl)dpx;color:%(muted)s}
.mk-entry .e{font-size:%(hint)dpx;line-height:%(hintl)dpx;color:%(red)s;font-weight:600;display:flex;align-items:center;gap:6px}
.mk-entry .e svg{width:14px;height:14px;flex:none}
.mk-entry .acts{display:flex;flex-wrap:wrap;gap:%(gapb)dpx;margin-top:8px}
.mk-entry .btn{min-height:%(fh)dpx;display:flex;align-items:center;justify-content:center;border:1px solid %(edge)s;border-radius:6px;background:#fff;padding:8px 16px;font-size:14px;line-height:20px;font-weight:600;color:%(text)s}
.mk-entry .btn.pri{border-color:%(purple)s;background:%(purple)s;color:#fff}
.mk-entry .ph{border:1px dashed #94a3b8;border-radius:4px;padding:0 6px;color:#475467;font-weight:500;white-space:nowrap}
.mk-entry .pick{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;min-height:%(fh)dpx;border:1px solid %(line)s;border-radius:6px;padding:8px 12px;font-size:14px}
.mk-entry .pick.off{background:%(page)s;color:%(muted)s}
.mk-entry .box{width:18px;height:18px;border:1px solid %(edge)s;border-radius:4px;flex:none;background:#fff}
.mk-entry .pick .why{flex-basis:100%%;padding-left:26px;font-size:12px;line-height:16px;color:%(muted)s}
.mk-entry .top{display:none;flex:1 0 100%%;background:#fff;border-bottom:1px solid %(line)s;padding:8px %(toppad)dpx;align-items:center;gap:12px}
.mk-entry .menu{flex:1;min-width:0;min-height:%(fh)dpx;display:flex;align-items:center;gap:8px;border:1px solid %(edge)s;border-radius:6px;background:#fff;padding:0 12px;font-size:14px;font-weight:600}
.mk-entry .menu svg{width:16px;height:16px;flex:none}
.mk-entry .menu .chev{margin-left:auto}
.mk-entry .panel{flex:1 0 100%%;background:#fff;border-bottom:1px solid %(line)s;padding:8px %(toppad)dpx;display:flex;flex-direction:column;gap:4px}
.mk-entry .panel .nav{min-height:%(fh)dpx}
.mk-entry .panel .who{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid %(line)s;padding-top:8px;margin-top:4px;font-size:14px;font-weight:600}
.mk-entry.phone{max-width:390px;width:100%%}
.mk-entry.phone .side,.mk-entry.phone .bar{display:none}
.mk-entry.phone .top{display:flex}
.mk-entry.phone .body{padding-left:%(padp)dpx;padding-right:%(padp)dpx}
@media (max-width:760px){.mk-entry .side,.mk-entry .bar{display:none}.mk-entry .top{display:flex}.mk-entry .body{padding-left:%(padp)dpx;padding-right:%(padp)dpx}}
.mk-entry h3.w{margin:0;font-size:30px;line-height:36px;font-weight:600}
.mk-entry .sub{margin:4px 0 0;font-size:14px;line-height:20px;color:%(muted)s}
.mk-entry .setup{display:flex;flex-direction:column;gap:8px;width:100%%;max-width:720px}
.mk-entry .sethead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:18px;line-height:28px;font-weight:600}
.mk-entry .prog{display:flex;gap:4px;height:8px}
.mk-entry .prog span{flex:1;border-radius:4px;background:%(green)s}
.mk-entry .item{border:1px solid %(line)s;border-radius:6px;background:#fff;padding:8px 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-height:%(fh)dpx}
.mk-entry .item .txt{flex:1 1 200px;min-width:0}
.mk-entry .item .tt{margin:0;font-size:14px;line-height:20px;font-weight:600}
.mk-entry .item .fine{margin:0;font-size:12px;line-height:20px;color:%(muted)s}
.mk-entry .good{display:inline-flex;align-items:center;gap:6px;min-height:24px;border:1px solid %(green)s;border-radius:6px;background:#fff;padding:2px 8px;font-size:12px;line-height:16px;font-weight:600;color:%(green)s;white-space:nowrap}
.mk-entry .good svg{width:14px;height:14px;flex:none}
.mk-entry .prog span.off{background:%(line)s}
.mk-entry .item.nx{border-color:%(purple)s;box-shadow:0 0 0 1px %(purple)s}
.mk-entry .info{display:inline-flex;align-items:center;min-height:24px;border:1px solid %(blue)s;border-radius:6px;background:#fff;padding:2px 8px;font-size:12px;line-height:16px;font-weight:600;color:%(blue)s;white-space:nowrap}
.mk-entry .item .btn{flex:0 1 200px}
.mk-entry .note{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;border:1px solid %(green)s;border-radius:6px;background:#fff;padding:8px 12px;font-size:14px;line-height:20px;width:100%%;max-width:720px}
.mk-entry .note .msg{flex:1 1 220px;min-width:0;display:flex;align-items:center;gap:8px;font-weight:600;color:%(green)s}
.mk-entry .note .msg svg{width:16px;height:16px;flex:none}
.mk-entry .wide{width:100%%;max-width:720px;display:flex;flex-direction:column;gap:16px}
.mk-entry .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px}
.mk-entry .tile{border:1px solid %(line)s;border-radius:8px;background:#fff;padding:12px;display:flex;flex-direction:column;gap:4px;min-width:0}
.mk-entry .tile .k{font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;color:%(muted)s}
.mk-entry .tile .v{font-size:24px;line-height:32px;font-weight:600}
.mk-entry .tile .s{font-size:12px;line-height:20px;color:%(muted)s}
.mk-entry .secb{border:1px solid %(line)s;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05);padding:16px;display:flex;flex-direction:column;gap:12px}
.mk-entry .sech{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:16px;line-height:24px;font-weight:600}
.mk-entry .row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;border:1px solid %(line)s;border-radius:6px;padding:8px 12px;font-size:14px;line-height:20px}
.mk-entry .row .txt{flex:1 1 180px;min-width:0;display:flex;flex-direction:column;gap:2px}
.mk-entry .row .fine{font-size:12px;line-height:20px;color:%(muted)s}
.mk-entry .track{height:12px;border:1px dashed #94a3b8;border-radius:6px;background:%(page)s}
.mk-entry .later{border:1px dashed #94a3b8;border-radius:6px;padding:16px 12px;font-size:14px;line-height:20px;color:#475467;width:100%%;max-width:720px}
.e-frames{display:flex;flex-direction:column;gap:12px;margin:12px 0}
.e-fig{max-width:900px;margin:0;border:1px solid %(line)s;border-radius:8px;background:#fff;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}
.e-fig figcaption{font-size:13px;line-height:20px;color:%(muted)s}
.e-fig .d-frame{border-radius:6px}
.e-h{margin:20px 0 8px;font-size:16px;line-height:24px;font-weight:600}
.mk-entry .side{gap:20px}
.mk-entry .grp{display:flex;flex-direction:column;gap:4px}
.mk-entry .grp + .grp{border-top:1px solid %(line)s;padding-top:16px}
.mk-entry .gh{padding:0 12px 4px;font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;letter-spacing:.16em;color:%(muted)s}
.mk-entry .nav{gap:12px}
.mk-entry .nav svg{width:16px;height:16px;flex:none}
.mk-entry .nav .pill{margin-left:auto;border:1px solid %(edge)s;border-radius:6px;padding:0 6px;font-size:12px;line-height:20px;font-weight:600;color:%(muted)s;background:#fff}
.mk-entry .full{width:100%%;display:flex;flex-direction:column;gap:16px}
.mk-entry .full > .head{border-bottom:1px solid %(line)s;padding-bottom:16px}
.mk-entry .q{width:%(qbox)dpx;height:%(qbox)dpx;margin:-10px 0;display:inline-flex;align-items:center;justify-content:center;flex:none;position:relative}
.mk-entry .q i{width:%(qdot)dpx;height:%(qdot)dpx;border:1px solid %(edge)s;border-radius:50%%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;line-height:1;font-weight:600;color:%(muted)s;background:#fff}
''' % dict(text=TEXT, page=PAGE, nav=NAV_W, qbox=Q_BOX, qdot=Q_DOT, line=LINE, muted=MUTED, padw=PAGE_PAD_WIDE, padp=PAGE_PAD_PHONE, title=TITLE_PX, titlel=TITLE_LINE,
           cardmax=CARD_MAX, cardpad=CARD_PAD, gapf=GAP_FIELDS, gapl=GAP_LABEL, label=LABEL_PX, labell=LABEL_LINE, fh=FIELD_H, edge=FIELD_EDGE,
           fr=FIELD_RADIUS, fp=FIELD_PAD, red=RED, toppad=TOP_PAD, green=GREEN, blue=BLUE, hint=HINT_PX, hintl=HINT_LINE, gapb=GAP_BUTTONS, purple=PURPLE)

CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6H20V20H4Z M4 10H20 M8 3V7 M16 3V7"/></svg>'
MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7H20 M4 12H20 M4 17H20"/></svg>'
CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9L12 15L18 9"/></svg>'
CHEV_UP = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 15L12 9L18 15"/></svg>'
TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12L10 17L19 7"/></svg>'
WARN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 3L22 20H2Z M12 10V14 M12 17V17.5"/></svg>'


SCREENS = []                                    # (page, screen name, [(action, where it leads)]) for every drawing


ICON = {
    'Home': '<path d="M4 11L12 4L20 11V20H14V14H10V20H4Z"/>',
    'Savings': '<path d="M4 8H20V19H4Z M4 8L7 5H17L20 8 M15 13.5H17"/>',
    'Goals': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    'Settings': '<circle cx="12" cy="12" r="3"/><path d="M12 3V6 M12 18V21 M3 12H6 M18 12H21 M5.6 5.6L7.8 7.8 M16.2 16.2L18.4 18.4 M5.6 18.4L7.8 16.2 M16.2 7.8L18.4 5.6"/>',
}
GROUPS = (('Start', ('Home',)), ('Money', ('Savings', 'Goals')), ('Support', ('Settings',)))

def svg(name):
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>' % ICON[name]


def navs(tall=False, done=0, on='Home'):
    """The grouped navigation: a small heading for each group, an icon for each link, and a label on a page not yet switched on.
    `done` is how many setup steps are saved. Once setup has ended it is 3, and no label shows.
    `on` is the page a person is on, or None on a screen that is none of the four."""
    out = []
    for head, names in GROUPS:
        links = ''.join('<span class="nav%s"%s>%s%s%s</span>' % (' on' if n == on else '', ' style="min-height:%dpx"' % FIELD_H if tall else '', svg(n), n,
                                                               '<span class="pill">Set up</span>' if (n == 'Savings' and done < 2) or (n == 'Goals' and done < 3) else '') for n in names)
        out.append('<div class="grp"><span class="gh">%s</span>%s</div>' % (head, links))
    return ''.join(out)


Q_MARK = '<span class="q" role="img" aria-label="More about setup"><i>?</i></span>'


def attrs(page, name, leads):
    """The name of a drawn screen and its ways out, as attributes the design check reads."""
    SCREENS.append((page, name, leads))
    return ' data-screen="%s" data-leads="%s"' % (name, ' | '.join('%s = %s' % pair for pair in leads))


def ways_out(page):
    """Every screen drawn on a page with each action and where it leads, built from the same list the check reads."""
    seen, rows = set(), [('Every screen', '<b>The navigation</b> leads to Home, Savings, Goals or Settings. <b>Sign out</b> leads to the sign-in screen.')]
    for pg, name, leads in SCREENS:
        if pg == page and name not in seen:
            seen.add(name)
            rows.append((name, ' '.join('<b>%s</b> leads to %s.' % pair for pair in leads if pair not in (OUT_NAV, OUT_SIGN))))
    return logo.rec(rows)


OUT_SIGN = ('Sign out', 'the sign-in screen')
OUT_NAV = ('The navigation', 'Home, Savings, Goals or Settings')


def ph(text):
    return '<span class="ph">%s</span>' % text


def field(label, hint, prefix='', icon='', error=''):
    box = '<span class="in%s">%s%s</span>' % (' err' if error else '', '<span class="pre">%s</span>' % prefix if prefix else '', icon)
    below = '<span class="e">%s%s</span>' % (WARN, error) if error else '<span class="h">%s</span>' % hint
    return '<div class="f"><span class="l">%s</span>%s%s</div>' % (label, box, below)


def pick(inner, off=''):
    return '<div class="pick%s"><span class="box"></span>%s%s</div>' % (' off' if off else '', inner, '<span class="why">%s</span>' % off if off else '')


def form_body(crumb, title, fields, primary, extra=''):
    """The inside of a form screen: its trail, its heading, and the card with its fields and buttons."""
    more = '<span class="btn">%s</span>' % extra if extra else ''
    return ('<p class="crumb">%s</p><h3 class="t">%s</h3><div class="card">%s'
            '<div class="acts"><span class="btn pri">%s</span>%s<span class="btn">Cancel</span></div></div>' % (crumb, title, ''.join(fields), primary, more))


def frame(crumb, title, fields, primary, leads, page='3', phone=False, menu_open=False, extra='', done=3):
    """A form screen. `leads` says where each button goes; `extra` is a third button, drawn between the other two.
    `done` is how many setup steps are saved: the household name shows once step 1 is saved."""
    who = (ph('household name') if done else '') + ph('name from Google')
    side = '<div class="side">%s%s</div>' % (logo.lockup_html(), navs(done=done))
    top = '<div class="top">%s<span class="menu">%sHome%s</span></div>' % (logo.tile_html(logo.TILE), MENU, CHEV_UP if menu_open else CHEV)
    panel = ('<div class="panel">%s<div class="who">%s<span class="btn" style="min-height:%dpx;padding:4px 12px">Sign out</span></div></div>'
             % (navs(tall=True, done=done), who, FIELD_H)) if menu_open else ''
    bar = '<div class="bar">%s<span class="btn" style="padding:4px 12px">Sign out</span></div>' % who
    body = '<div class="body">%s</div>' % form_body(crumb, title, fields, primary, extra)
    return ('<div class="d-frame"%s inert><div class="mk-entry%s">%s%s%s<div class="main">%s%s</div></div></div>'
            % (attrs(page, title, leads + [OUT_NAV, OUT_SIGN]), ' phone' if phone else '', top, panel, side, bar, body))


def step(n):
    return 'Home / Set up / Step %d of 3' % n


def shell(body, page, name, leads, phone=False, household=False, done=3, current='Home'):
    """The app frame around a screen: grouped navigation when wide, top bar with a menu button on a phone."""
    side = '<div class="side">%s%s</div>' % (logo.lockup_html(), navs(done=done, on=current))
    top = '<div class="top">%s<span class="menu">%s%s%s</span></div>' % (logo.tile_html(logo.TILE), MENU, current or 'Menu', CHEV)
    bar = '<div class="bar">%s%s<span class="btn" style="padding:4px 12px">Sign out</span></div>' % (ph('household name') if household else '', ph('name from Google'))
    return ('<div class="d-frame"%s inert><div class="mk-entry%s">%s%s<div class="main">%s<div class="body">%s</div></div></div></div>'
            % (attrs(page, name, leads + [OUT_NAV, OUT_SIGN]), ' phone' if phone else '', top, side, bar, body))


SETUP_STEPS = (('1. Name your household', 'Shown at the top of every page.', 'Name your household'),
               ('2. Add your first saving', 'A name and an amount. Switches on Savings.', 'Add a saving'),
               ('3. Set your first goal', 'A name, a target and a date. Switches on Goals.', 'Set a goal'))


def home_partial(done, page='3', phone=False):
    """The first-visit Home with some steps done, as approved on December 22, 2026: the current step has the outline and the only filled button."""
    rows = []
    for i, (title, fine, action) in enumerate(SETUP_STEPS):
        if i < done:
            rows.append('<div class="item"><div class="txt"><p class="tt">%s</p></div><span class="good">%sDone</span><span class="btn">Change</span></div>' % (title, TICK))
        elif i == done:
            rows.append('<div class="item nx" aria-current="step"><div class="txt"><p class="tt">%s</p></div><span class="btn pri">%s</span></div>' % (title, action))
        else:
            rows.append('<div class="item"><div class="txt"><p class="tt">%s</p></div><span class="btn">%s</span></div>' % (title, action))
    body = ('<div class="full"><div class="head"><h3 class="w">Home</h3></div>'
            '<div class="setup"><div class="sethead"><span style="display:flex;align-items:center;gap:4px">Set up%s</span></div>%s</div></div>' % (Q_MARK, ''.join(rows)))
    leads = [('Change', 'that step, opened with its saved values')] if done else []
    leads += [(SETUP_STEPS[i][2], 'step %d' % (i + 1)) for i in range(done, 3)]
    leads.append(('The ?', 'the same Home, with a short note floating over it'))
    return shell(body, page, 'Home with %d of 3 steps done' % done, leads, phone, household=done > 0, done=done)


def home_setup(page, phone=False, note=True, goal=True):
    """Home once set up, in its first state: what a person sees the moment setup ends, with or without a first goal."""
    msg = 'Setup is complete. Savings and Goals are switched on.' if goal else 'Setup is complete. Savings is switched on. Add a goal when you are ready.'
    line = ('<div class="note"><span class="msg">%s%s</span><span class="btn" style="min-height:%dpx">Dismiss</span></div>' % (TICK, msg, FIELD_H)) if note else ''
    need = ('<span class="v">%s</span><span class="s">across %s</span>' % (ph('amount'), ph('number of goals'))) if goal else '<span class="v" style="font-size:16px;line-height:32px">No goal yet</span><span class="s">Add one to see what it needs.</span>'
    tiles = ('<div class="tiles">'
             '<div class="tile"><span class="k">Total saved</span><span class="v">%s</span><span class="s">across %s</span></div>'
             '<div class="tile"><span class="k">Still needed for goals</span>%s</div>'
             '<div class="tile"><span class="k">Last updated</span><span class="v">%s</span><span class="s">by %s</span></div></div>'
             % (ph('amount'), ph('number of savings'), need, ph('date'), ph('name')))
    counts = ('Counts toward %s.' % ph('goal name')) if goal else 'Counts toward no goal yet.'
    savings = ('<div class="secb"><div class="sech">Savings<span class="btn pri">Add a saving</span></div>'
               '<div class="row"><div class="txt"><b>%s</b><span>%s</span><span class="fine">Updated %s by %s. %s</span></div><span class="btn">Update balance</span><span class="btn">Edit saving</span></div></div>'
               % (ph('saving name'), ph('amount'), ph('date'), ph('name'), counts))
    if goal:
        goals = ('<div class="secb"><div class="sech">Goals<span class="btn">Add a goal</span></div>'
                 '<div class="row"><div class="txt"><b>%s</b><div class="track" role="img" aria-label="How far along the goal is. The bar is drawn empty because no figure is invented."></div>'
                 '<span class="fine">%s saved of %s, by %s. %s still needed.</span></div><span class="btn">Edit goal</span></div></div>'
                 % (ph('goal name'), ph('amount'), ph('target amount'), ph('target date'), ph('amount')))
    else:
        goals = ('<div class="secb"><div class="sech">Goals<span class="btn">Add a goal</span></div>'
                 '<div class="later" style="max-width:none">No goal yet. A goal has a name, a target amount and a date, and your savings can count toward it.</div></div>')
    body = '<div><h3 class="w">Home</h3><p class="sub">%s</p></div><div class="wide">%s%s%s%s</div>' % (ph('household name'), line, tiles, savings, goals)
    leads = [('Add a saving', 'the saving form'), ('Update balance', 'the balance form for that saving'), ('Edit saving', 'the saving form with its saved values'),
             ('Add a goal', 'the goal form')]
    if goal:
        leads.append(('Edit goal', 'the goal form with its saved values'))
    if note:
        leads.append(('Dismiss', 'the same Home, without the line'))
    name = 'Home once set up' + ('' if goal else ', with no goal yet') + ('' if note else ', on a later visit')
    return shell(body, page, name, leads, phone, household=True)


def choose(label, hint):
    """A field where one of a short list is chosen."""
    return '<div class="f"><span class="l">%s</span><span class="in">%s%s</span><span class="h">%s</span></div>' % (label, ph('goal name'), CHEV, hint)


BACK_HOME = [('Cancel', 'Home, with nothing saved')]


def update_frame(page='3'):
    """The form a person reaches from "Update balance" on Home."""
    fields = [field('Amount', 'The balance as it stands now. The earlier amount is kept.', prefix='$'),
              field('Date the amount was true', 'Today, unless you are reading it from an older statement.', icon=CAL)]
    return frame('Home / Savings / %s' % ph('saving name'), 'Update the balance', fields, 'Save balance',
                 [('Save balance', 'Home, where the new amount and date show')] + BACK_HOME, page)


def add_saving_frame(page='3'):
    """The saving form after setup: the same fields as step 2, plus the goal the saving counts toward."""
    fields = STEP2 + [choose('Counts toward', 'Pick one goal, or No goal yet. A saving counts toward one goal at most.')]
    return frame('Home / Savings / Add a saving', 'Add a saving', fields, 'Save saving',
                 [('Save saving', 'Home, where the new saving is listed')] + BACK_HOME, page)


def edit_saving_frame(page='3'):
    """Changing a saving later: its name and the goal it counts toward. The balance has its own form."""
    fields = [field('Name of the saving', 'What you call it. Changing the name keeps every earlier amount.'),
              choose('Counts toward', 'Pick one goal, or No goal yet. Moving a saving changes both goals at once.')]
    return frame('Home / Savings / %s' % ph('saving name'), 'Edit the saving', fields, 'Save changes',
                 [('Save changes', 'Home, where the change shows')] + BACK_HOME, page)


def goal_frame(page='3', edit=False):
    """The goal form after setup, for a new goal or for changing one."""
    title, button = ('Edit the goal', 'Save changes') if edit else ('Add a goal', 'Save goal')
    crumb = 'Home / Goals / %s' % (ph('goal name') if edit else 'Add a goal')
    return frame(crumb, title, STEP3, button, [(button, 'Home, where the goal shows')] + BACK_HOME, page)


STEP1 = [field('Household name', 'The name everyone in the household will see. It can be changed later in Settings.')]
STEP2 = [
    field('Name of the saving', 'What you call it, such as the account or the pot it sits in.'),
    field('Amount', 'The balance as it stands. Type the figure from your own statement.', prefix='$'),
    field('Date the amount was true', 'Today, unless you are reading it from an older statement.', icon=CAL),
]
STEP2_ERR = [
    field('Name of the saving', 'What you call it, such as the account or the pot it sits in.'),
    field('Amount', '', prefix='$', error='Enter an amount. Use numbers only.'),
    field('Date the amount was true', 'Today, unless you are reading it from an older statement.', icon=CAL),
]
STEP3 = [
    field('Name of the goal', 'What you are saving toward.'),
    field('Target amount', 'How much the goal needs in all.', prefix='$'),
    field('Target date', 'When you want to reach it.', icon=CAL),
    '<div class="f"><span class="l">Savings that count toward this goal</span>%s%s<span class="h">A saving counts toward one goal at most.</span></div>'
    % (pick(ph('saving name')), pick(ph('saving name'), 'Already counts toward another goal')),
]


# Standard 12: the screens Home's buttons open, named for a page that does not draw them.
OPENS = (' Its buttons open the saving form, the balance form for that saving and the goal form.'
         ' Edit opens the saving form with its saved values, or the goal form with its saved values.'
         ' Each is drawn on <a href="3-information-entry.html#mockups">entering your information</a>. Sign out opens the sign-in screen.')


def fig(inner, caption):
    return '<figure class="e-fig">%s<figcaption>%s</figcaption></figure>' % (inner, caption)


def mockups():
    points = logo.ul([
        'One screen for each setup step. Saving a step opens the next one.',
        'The last step can be saved or skipped. Either way it opens Home once set up, which shows what was entered and what to do next.',
        'Every field has its label above it and a line of help under it.',
        'Fields are drawn empty. A dashed box marks where a real value appears.',
        'One filled button on each screen, and it says what it does: continue during setup, save afterwards.',
        'An error is written in words beside its field, with an icon and a thicker edge.',
        'On a phone the navigation folds into a menu button, as it does in the current app.',
    ])
    s1 = [('Save and continue', 'step 2'), ('Cancel', 'Home, with nothing saved')]
    s2 = [('Save and continue', 'step 3'), ('Cancel', 'Home, where step 1 is ticked')]
    s3 = [('Save and finish', 'Home once set up'), ('Skip for now', 'Home once set up, with no goal yet'), ('Cancel', 'Home, where two steps are ticked')]
    setup = ('<h3 class="e-h">During setup</h3><div class="e-frames">'
             + fig(frame(step(1), 'Name your household', STEP1, 'Save and continue', s1, done=0), 'Step 1. One field. Saving opens step 2. On every screen, Sign out opens the sign-in screen, drawn on <a href="1-sign-in.html">sign-in</a>.')
             + fig(frame(step(2), 'Add your first saving', STEP2, 'Save and continue', s2, done=1), 'Step 2. A saving is a balance and the date it was true. Saving opens step 3.')
             + fig(frame(step(3), 'Set your first goal', STEP3, 'Save and finish', s3, extra='Skip for now', done=2), 'Step 3. A goal can be saved now or skipped. Both open Home once set up.')
             + fig(home_setup('3'), 'Where Save and finish leads: Home once set up. Its full record is <a href="4-home-set-up.html">the next screen</a>.')
             + fig(home_setup('3', goal=False), 'Where Skip for now leads: the same Home, with an empty Goals part and a way to add one.')
             + '</div>')
    after = ('<h3 class="e-h">After setup, from Home</h3>'
             '<p style="margin:0">The same forms, reached from Home. Each button says what it does, and each returns to Home.</p><div class="e-frames">'
             + fig(add_saving_frame(), 'The saving form, opened by Add a saving. It has one more field than step 2: the goal the saving counts toward.')
             + fig(update_frame(), 'The balance form for that saving, opened by Update balance. Two fields. The earlier amount is kept.')
             + fig(edit_saving_frame(), 'The saving form with its saved values, opened by Edit saving. This is where a saving is moved to another goal, or to none.')
             + fig(goal_frame(), 'The goal form, opened by Add a goal. The savings that count toward it are picked here.')
             + fig(goal_frame(edit=True), 'The goal form with its saved values, opened by Edit goal. Savings can be added to the goal or taken off it.')
             + '</div>')
    states = ('<h3 class="e-h">An error, and a phone</h3><div class="e-frames">'
              + fig(frame(step(2), 'Add your first saving', STEP2_ERR, 'Save and continue', s2, done=1), 'Step 2 with a field left empty. The message says what to do, and the person stays on the screen.')
              + fig(frame(step(2), 'Add your first saving', STEP2, 'Save and continue', s2, done=1, phone=True), 'Step 2 on a phone, 390 pixels wide. The form starts directly under the top bar.')
              + fig(frame(step(2), 'Add your first saving', STEP2, 'Save and continue', s2, done=1, phone=True, menu_open=True), 'The same screen with the menu open. Each row is %d pixels tall.' % FIELD_H)
              + fig(home_setup('3', phone=True), 'Home once set up on a phone.')
              + '</div>')
    return points + setup + after + states


def walk():
    """The whole first visit, step by step: every button and where it leads."""
    steps = logo.rec([
        ('1. Sign in', 'An invited person signs in with Google. <a href="1-sign-in.html">The sign-in record</a> draws these screens.'),
        ('2. Welcome, the first time', 'A short welcome says what happens next. Its button, <b>Name your household</b>, opens step 1.'),
        ('3. Step 1', '<b>Save and continue</b> opens step 2. <b>Cancel</b> opens Home with nothing saved, where step 1 is the current step.'),
        ('4. Step 2', '<b>Save and continue</b> opens step 3. <b>Cancel</b> opens Home, where step 1 is ticked and step 2 is the current step.'),
        ('5. Step 3', '<b>Save and finish</b> opens Home once set up. <b>Skip for now</b> opens the same Home with no goal yet. <b>Cancel</b> opens Home, where two steps are ticked and step 3 is the current step.'),
        ('6. Home once set up', 'The person sees what they entered. They can add a saving, update a balance, edit a saving, add a goal or edit a goal. Each form returns to Home when it is saved or canceled.'),
    ])
    others = logo.rec([
        ('Leaving part way', 'Every saved step stays saved. On the next visit Home opens with those steps ticked and the next one marked, as drawn above. The person is never dropped into the middle of a form.'),
        ('Typing that was not saved', 'It is not kept. A step is saved only by its filled button.'),
        ('The back button of the browser', 'It shows the screen before. A step that was already saved opens with its saved values, and can be changed and saved again.'),
        ('Changing a finished step', 'A ticked step on Home has a Change button, which opens that step with its saved values.'),
        ('An error', 'The person stays on the screen. The message sits beside the field and says what to do.'),
        ('Signing out', 'Always in the top bar, or in the menu on a phone. Signing in again returns to Home.'),
        ('A saving and its goal', 'A new saving picks its goal on the saving form. An existing saving is moved with Edit saving. A goal picks its savings on the goal form. No page outside these is needed.'),
        ('No goal yet', 'Step 3 can be skipped. Home once set up then shows an empty Goals part with Add a goal. Nobody is held on the setup screen.'),
        ('Not designed yet', 'The Savings, Goals and Settings pages. They are in the navigation, and each gets its own record before it is built. Nothing on these screens depends on them.'),
        ('Found on this walk, and where it goes', 'Removing a saving or a goal, and exporting or deleting a household\'s records, have no screen yet. The database design allows both. The owner agreed on %s that they wait for the Settings, Savings and Goals pages. Until then a mistyped saving can be renamed and its balance corrected, and it cannot be removed. Those pages are the next screens to be designed, and are proposed for the plan of sprint 002.' % ANSWERED),
    ])
    return ('<p style="margin:0 0 8px">The first visit, from the person\'s side. Each row says what they see, what they can do and where it leads. No screen is a dead end.</p>'
            + steps + '<h3 class="e-h">Home with one step done</h3>'
            '<div class="e-frames">' + fig(home_partial(1, '3'), 'Home after step 1 is saved and the person comes back later. Step 1 is ticked and can be changed. Step 2 is the current step and holds the only filled button. With two steps done, step 3 is the one marked.') + '</div>'
            + '<h3 class="e-h">Other ways through</h3>' + others
            + '<p style="margin:12px 0 0">The owner accepted the rows about leaving part way, the back button and changing a finished step on %s.</p>' % ANSWERED
            + '<h3 class="e-h">Every screen and its ways out</h3><p style="margin:0 0 8px">Built from the same list a check reads before each commit. A screen with no way out stops the commit.</p>' + ways_out('3'))


def flow():
    return logo.rec([
        ('After step 1', 'Step 2 opens straight away.'),
        ('After step 2', 'Step 3 opens straight away.'),
        ('After step 3', 'Home once set up opens. It shows what was just entered and what to do next. It is drawn above, wide and on a phone.'),
        ('Why not a ticked list', 'An earlier drawing ended on the setup list with every step ticked. The owner pointed out that it left the person with nothing to do and no way on, so it was replaced.'),
        ('Cancel', 'Returns to Home and saves nothing. Steps already saved stay saved.'),
        ('Currency', 'United States dollars for everyone for now, shown as a fixed sign in front of each amount.'),
        ('One goal for each saving', 'A saving counts toward one goal at most. The owner confirmed this for now, and it may be looked at again.'),
        ('How one answer was read', 'The owner answered the second question with "b and clicked when all complete". It is read as: the next step opens, and the steps show as ticked on Home when all are complete. The owner then asked for the end of the flow to make sense to the person using it, which led to the drawing above.'),
    ])


def phone_nav():
    return ('<p style="margin:0 0 8px">The owner asked for this screen to stay close to the current app. Its layout was read, and only the layout is followed here.</p>'
            + logo.rec([
                ('What the current app does', 'Below %d pixels wide it hides the navigation column. A bar stays at the top with a menu button that names the page a person is on.' % FOLD_AT),
                ('What Fledge does', 'The same. The top bar holds the logo tile and the menu button. Opening the menu lists the pages, the signed-in name and Sign out.'),
                ('Sizes', 'The menu button and each row in the menu are %d pixels tall. The top bar has %d pixels of padding at its sides.' % (FIELD_H, TOP_PAD)),
                ('What it changes', 'The agreed first-visit Home shows its navigation above the page on a phone. It is redrawn to match, with the other mockups, and comes back for approval. The owner accepted this on December 21, 2026.'),
                ('Accepted', 'The owner accepted the folded navigation on December 21, 2026.'),
                ('What is not copied', 'No code, wording or figures from the current app. Only where the navigation sits and how it folds.'),
            ]))


def measurements():
    return logo.rec([
        ('Form card', 'At most %d pixels wide, with %d pixels of padding. It never stretches across a wide screen.' % (CARD_MAX, CARD_PAD)),
        ('Field', '%d pixels tall, with %d pixels of padding inside and corners of %d pixels.' % (FIELD_H, FIELD_PAD, FIELD_RADIUS)),
        ('Label', 'Inter, weight 600, %d pixels on a %d pixel line. It sits %d pixels above its field.' % (LABEL_PX, LABEL_LINE, GAP_LABEL)),
        ('Help and error text', 'Inter, %d pixels on a %d pixel line, directly under the field.' % (HINT_PX, HINT_LINE)),
        ('Space between fields', '%d pixels.' % GAP_FIELDS),
        ('Buttons', '%d pixels tall, %d pixels apart. The filled button comes first.' % (FIELD_H, GAP_BUTTONS)),
        ('Screen title', 'Inter, weight 600, %d pixels on a %d pixel line.' % (TITLE_PX, TITLE_LINE)),
        ('Page padding', '%d pixels at the sides on a wide screen, and %d on a phone. The current app uses 12 on a phone. The owner accepted %d, which matches the agreed sign-in screen.' % (PAGE_PAD_WIDE, PAGE_PAD_PHONE, PAGE_PAD_PHONE)),
        ('Navigation', 'A column %d pixels wide on a wide screen. Below %d pixels it folds into a menu button.' % (NAV_W, FOLD_AT)),
        ('Top bar on a phone', 'The logo tile and a menu button %d pixels tall, with %d pixels of padding at the sides.' % (FIELD_H, TOP_PAD)),
        ('Logo', 'The tile with the name, at the top left of the navigation, as the logo usage record sets out.'),
    ])


def contrast():
    rows = [
        ('Label on the card', TEXT, WHITE, 4.5), ('Help text on the card', MUTED, WHITE, 4.5),
        ('The edge of a field against the card', FIELD_EDGE, WHITE, 3), ('White text on the filled button', WHITE, PURPLE, 4.5),
        ('The filled button against the card', PURPLE, WHITE, 3), ('Error text on the card', RED, WHITE, 4.5),
        ('The edge of a field in error against the card', RED, WHITE, 3), ('The focus outline against the card', BLUE, WHITE, 3),
        ('The word Done and its tick on the card', GREEN, WHITE, 4.5),
        ('The outline around the current step against the page', PURPLE, PAGE, 3),
    ]
    out = []
    for name, a, b, need in rows:
        c = logo.contrast(a, b)
        ok = c >= need
        out.append((name, '<b class="%s" data-contrast="%s,%s">%s to 1. %s</b> It needs %s to 1.' % ('d-yes' if ok else 'd-no', a, b, logo.n(c), 'Passes.' if ok else 'Fails.', logo.n(need))))
    light = logo.contrast(LINE, WHITE)
    note = ('<p style="margin:12px 0 0"><b>One thing this turned up.</b> The pale line used around cards measures %s against white, under the 3 to 1 a field needs. '
            'So a field takes the secondary text color for its edge. Cards keep the pale line, because a card is not something a person types into.</p>'
            % ('<span data-contrast="%s,%s">%s to 1</span>' % (LINE, WHITE, logo.n(light))))
    return '<p style="margin:0 0 8px">Each pairing is worked out from its two colors.</p>' + logo.rec(out) + note


def questions():
    return '<div class="d-grid">' + ''.join([
        logo.q(18, 'One screen for each step, or one long form?',
               ['One screen for each step, as drawn. Each has a single thing to finish.',
                'One page holding all three, filled in from top to bottom.'],
               'a, on %s. It matches the three setup steps on Home, and each screen has one main button.' % ANSWERED, 'a'),
        logo.q(19, 'What does a person see after saving a step?',
               ['Home, with the finished step ticked and the next one marked.',
                'The next step, opened straight away.'],
               'b, on %s. The suggestion was a. The owner chose to move straight on, with the steps ticked on Home once all are complete.' % ANSWERED, 'b'),
        logo.q(20, 'How is the currency shown?',
               ['United States dollars for everyone for now, as a fixed sign in front of each amount.',
                'Each household picks its currency when it is named.'],
               'a, on %s. It confirms the one currency that the database design had assumed.' % ANSWERED, 'a'),
        q23(),
    ]) + '</div>'


STANDARDS = [
    'Every field has a label that stays visible above it. Help text is never the only label.',
    'An error is written in words beside its field. Color is never the only signal.',
    'Every field and button is at least 44 pixels tall, and no text is smaller than 12 pixels.',
    'The edge of every field reaches a contrast of at least 3 to 1 against the card.',
    'Nothing shown is invented. Fields are empty until a person types in them.',
    'Every figure a person enters records who entered it and when.',
    'One filled button on each screen.',
]


# ---------------------------------------------------------------- screen 4, Home once set up

def home_mockups():
    points = logo.ul([
        'This is what a person sees the moment setup ends, and on every visit after.',
        'A line at the top confirms that setup is complete. It can be dismissed.',
        'Three tiles lead: the total saved, what the goals still need, and when a balance was last updated.',
        'Savings come before goals, because adding and updating savings is what a person does most.',
        'Every figure is a dashed box. Nothing is invented, so even the progress bar is drawn empty.',
        'One filled button: Add a saving.',
        'Every button leads to a screen that is drawn. None leads to a page that is not designed.',
    ])
    return (points + '<div class="e-frames">'
            + fig(home_setup('4'), 'Home once set up, straight after setup, on a wide screen.' + OPENS)
            + fig(home_setup('4', phone=True), 'The same on a phone, 390 pixels wide. The tiles sit two to a row.')
            + fig(home_setup('4', goal=False), 'When the goal was skipped. The Goals part says what a goal is and offers Add a goal.')
            + fig(home_setup('4', note=False), 'On a later visit, after the line is dismissed.')
            + '</div>')


def home_actions():
    return ('<p style="margin:0 0 8px">Everything a person can do here, and where each leads. Each form is drawn on <a href="3-information-entry.html#mockups">entering your information</a>, and each returns to Home.</p>' + ways_out('4'))


def home_measurements():
    return logo.rec([
        ('Content width', 'At most 720 pixels, so lines stay short on a wide screen.'),
        ('Tiles', 'Three in a row on a wide screen and two on a phone, %d pixels apart. Each has %d pixels of padding.' % (12, 12)),
        ('Figure in a tile', 'Inter, weight 600, 24 pixels on a 32 pixel line. Its label is 12 pixels in capitals, and its note is 12 pixels.'),
        ('Section', 'A card with %d pixels of padding and %d pixels between its rows.' % (16, 12)),
        ('Row', 'At least %d pixels tall, with its button at the right, or under the text on a phone.' % FIELD_H),
        ('Buttons', '%d pixels tall. One is filled.' % FIELD_H),
        ('Progress bar', '12 pixels tall. On the drawing it is empty with a dashed edge, because no figure is invented.'),
        ('Screen title', 'Inter, weight 600, 30 pixels on a 36 pixel line, as on the first-visit Home.'),
        ('Page padding and navigation', 'As on <a href="3-information-entry.html#measurements">entering your information</a>.'),
    ])


def home_contrast():
    rows = [('Figures and names on a card', TEXT, WHITE, 4.5), ('Labels and notes on a card', MUTED, WHITE, 4.5),
            ('White text on the filled button', WHITE, PURPLE, 4.5), ('The edge of a button against a card', FIELD_EDGE, WHITE, 3),
            ('The confirming line and its tick on white', GREEN, WHITE, 4.5), ('The screen title on the page', TEXT, PAGE, 4.5)]
    out = []
    for name, a, b, need in rows:
        c = logo.contrast(a, b)
        ok = c >= need
        out.append((name, '<b class="%s" data-contrast="%s,%s">%s to 1. %s</b> It needs %s to 1.' % ('d-yes' if ok else 'd-no', a, b, logo.n(c), 'Passes.' if ok else 'Fails.', logo.n(need))))
    return '<p style="margin:0 0 8px">Each pairing is worked out from its two colors.</p>' + logo.rec(out)


def home_questions():
    """Answered questions, kept with their options in the record's history."""
    return '<div class="d-grid">' + ''.join([
        logo.q(21, 'What happens to the setup list once all three steps are done?',
               ['It is replaced by one line that confirms setup, which the person can dismiss. This is what is drawn.',
                'It disappears at once, with nothing said.',
                'It stays on Home, fully ticked, until the person hides it.'],
               'a, on %s. The person gets a clear end to setup, and Home then belongs to their savings and goals.' % ANSWERED, 'a'),
        logo.q(22, 'Which button on Home is the filled one?',
               ['Add a saving. Most households have more than one, and it is the next thing to do after setup.',
                'Update balance, since that is what a person does on most later visits.',
                'None. Every button on Home is outlined.'],
               'a, on %s. It can change to Update balance later, once there is a record of what people do most.' % ANSWERED, 'a'),
    ]) + '</div>'


def q23():
    return logo.q(23, 'Does a household need a goal to finish setup?',
        ['No. Step 3 can be skipped, and Home once set up shows an empty Goals part with Add a goal. This is what is drawn.',
         'Yes. Setup is not complete until a first goal is set.'],
        'a, on %s. Some people want to track savings before they name a goal. Holding them on the setup screen would be a dead end.' % ANSWERED, 'a')


HOME_STANDARDS = [
    'Every screen has a way in, something to do and a way out. Home is never a dead end.',
    'Every figure shows where it came from: who entered it and when.',
    'Nothing shown is invented. A total or a share is calculated from what people entered, when it is shown.',
    'Text reaches a contrast of at least 4.5 to 1, and color is never the only signal.',
    'Every button is at least 44 pixels tall, and no text is smaller than 12 pixels.',
    'One filled button on the screen.',
    'The design accounts for exporting and deleting a person\'s records.',
]
