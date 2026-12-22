# Builds the blocks for screen 3, "Entering your information".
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
ANSWERED = 'December 21, 2026'
TITLE_PX, TITLE_LINE = 24, 32

CSS = '''
.mk-entry{font-family:Inter,ui-sans-serif,system-ui,sans-serif;color:%(text)s;background:%(page)s;display:flex;flex-wrap:wrap;align-items:stretch}
.mk-entry *{box-sizing:border-box}
.mk-entry .side{flex:1 0 %(nav)dpx;max-width:100%%;background:#fff;border-right:1px solid %(line)s;padding:20px 16px;display:flex;flex-direction:column;gap:24px}
.mk-entry .navs{display:flex;flex-direction:column;gap:4px}
.mk-entry .nav{display:flex;align-items:center;min-height:40px;padding:0 12px;border-radius:6px;font-size:14px;font-weight:600;color:%(muted)s}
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
.mk-entry .later{border:1px dashed #94a3b8;border-radius:6px;padding:16px 12px;font-size:14px;line-height:20px;color:#475467;width:100%%;max-width:720px}
.e-frames{display:flex;flex-direction:column;gap:12px;margin:12px 0}
.e-fig{max-width:900px;margin:0;border:1px solid %(line)s;border-radius:8px;background:#fff;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}
.e-fig figcaption{font-size:13px;line-height:20px;color:%(muted)s}
.e-fig .d-frame{border-radius:6px}
.e-h{margin:20px 0 8px;font-size:16px;line-height:24px;font-weight:600}
''' % dict(text=TEXT, page=PAGE, nav=NAV_W, line=LINE, muted=MUTED, padw=PAGE_PAD_WIDE, padp=PAGE_PAD_PHONE, title=TITLE_PX, titlel=TITLE_LINE,
           cardmax=CARD_MAX, cardpad=CARD_PAD, gapf=GAP_FIELDS, gapl=GAP_LABEL, label=LABEL_PX, labell=LABEL_LINE, fh=FIELD_H, edge=FIELD_EDGE,
           fr=FIELD_RADIUS, fp=FIELD_PAD, red=RED, toppad=TOP_PAD, green=GREEN, hint=HINT_PX, hintl=HINT_LINE, gapb=GAP_BUTTONS, purple=PURPLE)

CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6H20V20H4Z M4 10H20 M8 3V7 M16 3V7"/></svg>'
MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7H20 M4 12H20 M4 17H20"/></svg>'
CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9L12 15L18 9"/></svg>'
CHEV_UP = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 15L12 9L18 15"/></svg>'
TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12L10 17L19 7"/></svg>'
WARN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 3L22 20H2Z M12 10V14 M12 17V17.5"/></svg>'


def ph(text):
    return '<span class="ph">%s</span>' % text


def field(label, hint, prefix='', icon='', error=''):
    box = '<span class="in%s">%s%s</span>' % (' err' if error else '', '<span class="pre">%s</span>' % prefix if prefix else '', icon)
    below = '<span class="e">%s%s</span>' % (WARN, error) if error else '<span class="h">%s</span>' % hint
    return '<div class="f"><span class="l">%s</span>%s%s</div>' % (label, box, below)


def pick(inner, off=''):
    return '<div class="pick%s"><span class="box"></span>%s%s</div>' % (' off' if off else '', inner, '<span class="why">%s</span>' % off if off else '')


def frame(step, title, fields, primary, phone=False, menu_open=False):
    navs = '<span class="nav on">Home</span><span class="nav">Savings</span><span class="nav">Goals</span><span class="nav">Settings</span>'
    side = '<div class="side">%s<div class="navs">%s</div></div>' % (logo.lockup_html(), navs)
    top = '<div class="top">%s<span class="menu">%sHome%s</span></div>' % (logo.tile_html(logo.TILE), MENU, CHEV_UP if menu_open else CHEV)
    panel = ('<div class="panel">%s<div class="who">%s<span class="btn" style="min-height:%dpx;padding:4px 12px">Sign out</span></div></div>'
             % (navs, ph('name from Google'), FIELD_H)) if menu_open else ''
    bar = '<div class="bar">%s<span class="btn" style="min-height:32px;padding:4px 12px">Sign out</span></div>' % ph('name from Google')
    body = ('<div class="body"><p class="crumb">Home / Set up / Step %d of 3</p><h3 class="t">%s</h3><div class="card">%s'
            '<div class="acts"><span class="btn pri">%s</span><span class="btn">Cancel</span></div></div></div>' % (step, title, ''.join(fields), primary))
    return ('<div class="d-frame" inert><div class="mk-entry%s">%s%s%s<div class="main">%s%s</div></div></div>'
            % (' phone' if phone else '', top, panel, side, bar, body))


def home_done(phone=False):
    """Home straight after step 3 is saved: the last state of the first-visit Home."""
    navs = '<span class="nav on">Home</span><span class="nav">Savings</span><span class="nav">Goals</span><span class="nav">Settings</span>'
    side = '<div class="side">%s<div class="navs">%s</div></div>' % (logo.lockup_html(), navs)
    top = '<div class="top">%s<span class="menu">%sHome%s</span></div>' % (logo.tile_html(logo.TILE), MENU, CHEV)
    bar = '<div class="bar">%s%s<span class="btn" style="min-height:32px;padding:4px 12px">Sign out</span></div>' % (ph('household name'), ph('name from Google'))
    done = '<span class="good">%sDone</span>' % TICK
    steps = ''.join('<div class="item"><div class="txt"><p class="tt">%s</p><p class="fine">%s</p></div>%s</div>' % (a, b, done) for a, b in (
        ('1. Name your household', 'Shown at the top of every page.'),
        ('2. Add your first saving', 'Savings is switched on.'),
        ('3. Set your first goal', 'Goals is switched on.')))
    body = ('<div class="body"><div><h3 class="w">Welcome, %s</h3><p class="sub">All three steps are done.</p></div>'
            '<div class="setup"><div class="sethead">Set up<span class="good">%s3 of 3 done</span></div>'
            '<div class="prog" role="img" aria-label="Setup progress: 3 of 3 steps done"><span></span><span></span><span></span></div>%s</div>'
            '<div class="later">What Home shows under the steps is decided on the next record, Home once set up. Nothing is drawn here until it is.</div></div>'
            % (ph('first name'), TICK, steps))
    return ('<div class="d-frame" inert><div class="mk-entry%s">%s%s<div class="main">%s%s</div></div></div>' % (' phone' if phone else '', top, side, bar, body))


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


def fig(inner, caption):
    return '<figure class="e-fig">%s<figcaption>%s</figcaption></figure>' % (inner, caption)


def mockups():
    points = logo.ul([
        'One screen for each setup step. Saving a step opens the next one, and saving the last opens Home with every step ticked.',
        'Every field has its label above it and a line of help under it.',
        'Fields are drawn empty. A dashed box marks where a real value appears.',
        'One filled button on each screen. Cancel returns to Home and saves nothing.',
        'An error is written in words beside its field, with an icon and a thicker edge.',
        'On a phone the navigation folds into a menu button, as it does in the current app.',
    ])
    return (points + '<div class="e-frames">'
            + fig(frame(1, 'Name your household', STEP1, 'Save and continue'), 'Step 1. One field. Saving opens step 2.')
            + fig(frame(2, 'Add your first saving', STEP2, 'Save and continue'), 'Step 2. A saving is a balance and the date it was true. Saving opens step 3.')
            + fig(frame(3, 'Set your first goal', STEP3, 'Save and finish'), 'Step 3. A saving that already counts toward another goal cannot be picked. Saving returns to Home.')
            + fig(home_done(), 'Home after Save and finish. All three steps are ticked, each with the word Done. This is the last state of the first-visit Home.')
            + fig(home_done(phone=True), 'The same Home on a phone, with the navigation folded into the menu button.')
            + fig(frame(2, 'Add your first saving', STEP2_ERR, 'Save and continue'), 'Step 2 with a field left empty. The message says what to do.')
            + fig(frame(2, 'Add your first saving', STEP2, 'Save and continue', phone=True), 'Step 2 on a phone, 390 pixels wide. The form starts directly under the top bar.')
            + fig(frame(2, 'Add your first saving', STEP2, 'Save and continue', phone=True, menu_open=True), 'The same screen with the menu open. Each row is %d pixels tall.' % FIELD_H)
            + '</div>')


def flow():
    return logo.rec([
        ('After step 1', 'Step 2 opens straight away.'),
        ('After step 2', 'Step 3 opens straight away.'),
        ('After step 3', 'Home opens, with all three steps shown as ticked. It is drawn above, wide and on a phone.'),
        ('Which Home this is', 'The last state of the first-visit Home. The point where it becomes Home once set up, and what it shows under the steps, is decided on that record.'),
        ('Cancel', 'Returns to Home and saves nothing. Steps already saved stay saved.'),
        ('Currency', 'United States dollars for everyone for now, shown as a fixed sign in front of each amount.'),
        ('One goal for each saving', 'A saving counts toward one goal at most. The owner confirmed this for now, and it may be looked at again.'),
        ('How one answer was read', 'The owner answered the second question with "b and clicked when all complete". It is read as: the next step opens, and the steps show as ticked on Home when all are complete. The owner looked at this reading and asked to see the ticked Home drawn, which is now above.'),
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
        ('The word Done and its tick on the card', GREEN, WHITE, 4.5), ('The filled progress bar against the page', GREEN, PAGE, 3),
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
