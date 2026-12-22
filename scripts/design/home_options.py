# Builds the review page "Home on a first visit: options".
# Three drawings of the same screen for the owner to choose from. Nothing here is approved.
# No figure is invented: where a figure will appear later, the drawing says that none exists yet.
import logo_usage as logo
import screen_entry as entry
from screen_entry import ph, fig, FIELD_H, TEXT, WHITE, MUTED, PURPLE, PAGE, FIELD_EDGE, LINE, BLUE, MENU, CHEV, CHEV_UP

PAGE_NO = 'options'
TINT = '#f6effd'                                # purple at 7 percent on white, worked out so contrast can be measured
ACTION_W = 224                                  # the column that holds each row's button
Q_BOX, Q_DOT = 44, 20

ICON = {
    'Home': '<path d="M4 11L12 4L20 11V20H14V14H10V20H4Z"/>',
    'Savings': '<path d="M4 8H20V19H4Z M4 8L7 5H17L20 8 M15 13.5H17"/>',
    'Goals': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    'Settings': '<circle cx="12" cy="12" r="3"/><path d="M12 3V6 M12 18V21 M3 12H6 M18 12H21 M5.6 5.6L7.8 7.8 M16.2 16.2L18.4 18.4 M5.6 18.4L7.8 16.2 M16.2 7.8L18.4 5.6"/>',
}
GROUPS = (('Start', ('Home',)), ('Money', ('Savings', 'Goals')), ('Support', ('Settings',)))

CSS = '''
.mk-entry.opt .side{gap:20px}
.mk-entry.opt .grp{display:flex;flex-direction:column;gap:4px}
.mk-entry.opt .grp + .grp{border-top:1px solid %(line)s;padding-top:16px}
.mk-entry.opt .gh{padding:0 12px 4px;font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;letter-spacing:.16em;color:%(muted)s}
.mk-entry.opt .nav{gap:12px}
.mk-entry.opt .nav svg{width:16px;height:16px;flex:none}
.mk-entry.opt .nav .pill{margin-left:auto;border:1px solid %(edge)s;border-radius:6px;padding:0 6px;font-size:12px;line-height:20px;font-weight:600;color:%(muted)s;background:#fff}
.mk-entry.opt .full{width:100%%;display:flex;flex-direction:column;gap:16px}
.mk-entry.opt .head{border-bottom:1px solid %(line)s;padding-bottom:16px}
.mk-entry.opt .sech .cnt{margin-right:auto;margin-left:8px}
.mk-entry.opt .setup{max-width:none}
.mk-entry.opt .item .btn{flex:0 0 %(action)dpx}
.mk-entry.opt.phone .item .btn{flex:1 0 100%%}
.mk-entry.opt .q{width:%(qbox)dpx;height:%(qbox)dpx;margin:-10px 0;display:inline-flex;align-items:center;justify-content:center;flex:none;position:relative}
.mk-entry.opt .q i{width:%(qdot)dpx;height:%(qdot)dpx;border:1px solid %(edge)s;border-radius:50%%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;line-height:1;font-weight:600;color:%(muted)s;background:#fff}
.mk-entry.opt .q.open i{border-color:%(blue)s;color:%(blue)s;box-shadow:0 0 0 2px %(blue)s}
.mk-entry.opt .tipf{position:absolute;top:40px;left:0;z-index:2;width:260px;border:1px solid %(edge)s;border-radius:6px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:12px;display:flex;flex-direction:column;gap:8px;font-size:14px;line-height:20px;font-weight:400;color:%(text)s;text-transform:none;letter-spacing:0}
.mk-entry.opt .tipf .btn{align-self:flex-start}
.mk-entry.opt .mini{border:1px solid %(line)s;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05);padding:12px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;font-size:14px;line-height:20px}
.mk-entry.opt .mini b{font-size:16px;line-height:24px}
.mk-entry.opt .mini .st{margin-left:auto;border:1px solid %(edge)s;border-radius:6px;padding:2px 8px;font-size:12px;line-height:16px;font-weight:600;color:%(muted)s;background:#fff;white-space:nowrap}
.mk-entry.opt .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.mk-entry.opt .notes{border:1px solid %(line)s;border-radius:8px;background:#fff;min-height:%(fh)dpx;padding:0 16px;display:flex;align-items:center;gap:8px;font-size:14px;line-height:20px;font-weight:600}
.mk-entry.opt .notes svg{width:16px;height:16px;margin-left:auto;flex:none}
.mk-entry.opt .notice{border:1px solid %(edge)s;border-radius:8px;background:#fff;padding:8px 8px 8px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;font-size:14px;line-height:20px;font-weight:600}
.mk-entry.opt .notice .msg{flex:1 1 200px;min-width:0}
.mk-entry.opt .strip{border:1px solid rgba(126,34,206,.3);border-radius:8px;background:%(tint)s;padding:12px;display:flex;flex-direction:column;gap:8px}
.mk-entry.opt .strip .k{font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;letter-spacing:.16em;color:%(purple)s}
.mk-entry.opt .three{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}
.mk-entry.opt .three .btn{justify-content:flex-start;gap:8px}
.mk-entry.opt .three .btn .n{color:%(muted)s}
.mk-entry.opt .figs{border:1px solid %(line)s;border-radius:8px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.05);padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:16px}
.mk-entry.opt .figs .k{font-size:12px;line-height:16px;font-weight:600;text-transform:uppercase;color:%(muted)s}
.mk-entry.opt .figs .none{display:block;margin:4px 0;border:1px dashed #94a3b8;border-radius:6px;padding:4px 8px;font-size:16px;line-height:24px;font-weight:600;color:#475467}
.mk-entry.opt .figs .s{font-size:12px;line-height:20px;color:%(muted)s}
.o-frame{max-width:none}
.o-tag{display:inline-flex;align-items:center;min-height:24px;border:1px solid %(purple)s;border-radius:6px;padding:2px 8px;font-size:12px;line-height:16px;font-weight:600;color:%(purple)s;background:#fff;margin-right:8px}
.o-wrap{max-width:390px}
''' % dict(line=LINE, muted=MUTED, edge=FIELD_EDGE, action=ACTION_W, qbox=Q_BOX, qdot=Q_DOT, blue=BLUE, text=TEXT, fh=FIELD_H, tint=TINT, purple=PURPLE)

STEPS = (('Name your household', 'step 1'), ('Add a saving', 'step 2'), ('Set a goal', 'step 3'))
STEP_TITLES = ('Name your household', 'Add your first saving', 'Set your first goal')
HELP = 'Three steps. Each one switches on a page. A step can be changed after it is saved.'


def svg(name):
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>' % ICON[name]


def navs(tall=False, done=0):
    """The grouped navigation: a small heading for each group, an icon for each link, and a label on a page not yet switched on."""
    out = []
    for head, names in GROUPS:
        links = ''.join('<span class="nav%s"%s>%s%s%s</span>' % (' on' if n == 'Home' else '', ' style="min-height:%dpx"' % FIELD_H if tall else '', svg(n), n,
                                                               '<span class="pill">Set up</span>' if (n == 'Savings' and done < 2) or n == 'Goals' else '') for n in names)
        out.append('<div class="grp"><span class="gh">%s</span>%s</div>' % (head, links))
    return ''.join(out)


def q(opened=False):
    tip = '<span class="tipf"><span>%s</span><span class="btn">Close</span></span>' % HELP if opened else ''
    return '<span class="q%s" role="img" aria-label="More about setup"><i>?</i>%s</span>' % (' open' if opened else '', tip)


def shell(body, name, leads, phone=False, page=None, done=0):
    """The app frame for options B and C: grouped navigation with icons when wide, and the menu drawn open on a phone."""
    side = '<div class="side">%s%s</div>' % (logo.lockup_html(), navs(done=done))
    top = '<div class="top">%s<span class="menu">%sHome%s</span></div>' % (logo.tile_html(logo.TILE), MENU, CHEV_UP)
    panel = ('<div class="panel">%s<div class="who">%s<span class="btn" style="min-height:%dpx;padding:4px 12px">Sign out</span></div></div>'
             % (navs(tall=True, done=done), (ph('household name') if done else '') + ph('name from Google'), FIELD_H)) if phone else ''
    bar = '<div class="bar">%s%s<span class="btn" style="min-height:32px;padding:4px 12px">Sign out</span></div>' % (ph('household name') if done else '', ph('name from Google'))
    return ('<div class="d-frame"%s inert><div class="mk-entry opt%s">%s%s%s<div class="main">%s<div class="body">%s</div></div></div></div>'
            % (entry.attrs(page or PAGE_NO, name, leads + [('Savings or Goals in the navigation', 'Savings or Goals, once its step is done'), ('Settings in the navigation', 'Settings'), entry.OUT_SIGN]),
               ' phone' if phone else '', top if phone else '', panel, '' if phone else side, '' if phone else bar, body))


LEADS = [('Name your household', 'setup step 1'), ('Add a saving', 'setup step 2'), ('Set a goal', 'setup step 3')]
MORE = [('The ?', 'the same Home, with a short note floating over it'), ('About this page', 'the same Home, with its notes opened below')]


def rows():
    out = []
    for i, title in enumerate(STEP_TITLES):
        action = STEPS[i][0]
        if i == 0:
            out.append('<div class="item nx"><div class="txt"><p class="tt">%d. %s</p></div><span class="info">Next</span><span class="btn pri">%s</span></div>' % (i + 1, title, action))
        else:
            out.append('<div class="item"><div class="txt"><p class="tt">%d. %s</p></div><span class="btn">%s</span></div>' % (i + 1, title, action))
    return ''.join(out)


def minis():
    return ('<div class="two"><div class="mini"><b>Savings</b><span class="st">After step 2</span></div>'
            '<div class="mini"><b>Goals</b><span class="st">After step 3</span></div></div>')


NOTES = '<div class="notes">About this page%s</div>' % CHEV


def option_b(phone=False, opened=False):
    body = ('<div class="full"><div class="head"><h3 class="w">Home</h3></div>'
            '<div class="setup"><div class="sethead"><span style="display:flex;align-items:center;gap:4px">Set up%s</span><span class="info">0 of 3 done</span></div>%s</div>%s%s</div>'
            % (q(opened), rows(), minis(), NOTES))
    name = 'Option B' + (', on a phone with the menu open' if phone else '') + (', with the note open' if opened else '')
    leads = LEADS + ([('Close', 'the same Home, with the note closed')] if opened else MORE)
    return shell(body, name, leads, phone)


def option_c(phone=False):
    notice = '<div class="notice"><span class="msg">Set up: 0 of 3 done</span><span class="btn pri">Start setup</span></div>'
    strip = ('<div class="strip"><span class="k">First actions</span><div class="three">%s</div></div>'
             % ''.join('<span class="btn"><span class="n">%d</span>%s</span>' % (i + 1, s[0]) for i, s in enumerate(STEPS)))
    figs = ('<div class="figs">'
            '<div><span class="k">Total saved</span><span class="none">No figure yet</span><span class="s">After step 2</span></div>'
            '<div><span class="k">Still needed for goals</span><span class="none">No figure yet</span><span class="s">After step 3</span></div>'
            '<div><span class="k">Last updated</span><span class="none">No date yet</span><span class="s">After step 2</span></div></div>')
    body = ('<div class="full"><div class="head"><h3 class="w">Home</h3></div>%s%s%s%s%s</div>' % (notice, strip, figs, minis(), NOTES))
    name = 'Option C' + (', on a phone with the menu open' if phone else '')
    return shell(body, name, [('Start setup', 'setup step 1')] + LEADS + [MORE[1]], phone)


def tag(letter):
    return '<span class="o-tag">Option %s</span>' % letter


def mockups(approved):
    """`approved` is the agreed first-visit Home exactly as its own record draws it."""
    intro = logo.ul([
        'Three drawings of the same screen: Home the first time a person signs in. Pick one, or parts of each.',
        'A is the approved screen, unchanged. B and C move it toward the current app, in layout, look and what is shown.',
        'Every option keeps Fledge\'s own standards: one filled button, buttons 44 pixels tall, purple, and a "?" that opens by tap, key or hover.',
        'No figure is invented. On a first visit there are none, so option C says "No figure yet" where each will appear.',
        'On a phone the menu is drawn open, so the pages, the name and Sign out are shown to be reachable.',
    ])
    a = ('<h3 class="e-h">%sAs approved, unchanged</h3><div class="e-frames">' % tag('A')
         + '<figure class="e-fig o-frame">%s<figcaption>Option A on a wide screen. The setup list leads, with a help line under each step. Two cards below wait for their steps. The numbered markers pointed to notes on its earlier record.</figcaption></figure>' % approved
         + '<figure class="e-fig o-frame"><div class="o-wrap">%s</div><figcaption>Option A at 390 pixels. The navigation sits above the page. Folding it into a menu button is already agreed for the redraw.</figcaption></figure>' % approved
         + '</div>')
    b = ('<h3 class="e-h">%sA lighter step toward the current app</h3><div class="e-frames">' % tag('B')
         + '<figure class="e-fig o-frame">%s<figcaption>Option B on a wide screen. The word Home alone as the title, plain numbered rows with each button in a column at the right, and the help folded behind the "?" and "About this page".</figcaption></figure>' % option_b()
         + '<figure class="e-fig o-frame">%s<figcaption>Option B with the "?" open. The note floats over the page and moves nothing.</figcaption></figure>' % option_b(opened=True)
         + '<figure class="e-fig o-frame">%s<figcaption>Option B on a phone, 390 pixels wide, with the menu open. The menu leads to Savings or Goals, to Settings, and through Sign out to the sign-in screen. Each step button opens setup step 1, setup step 2 or setup step 3.</figcaption></figure>' % option_b(phone=True)
         + '</div>')
    c = ('<h3 class="e-h">%sA fuller step: layout, look and what is shown</h3><div class="e-frames">' % tag('C')
         + '<figure class="e-fig o-frame">%s<figcaption>Option C on a wide screen. A notice bar with the one filled button, a tinted strip of first actions, then a card of key figures that says none exists yet.</figcaption></figure>' % option_c()
         + '<figure class="e-fig o-frame">%s<figcaption>Option C on a phone, 390 pixels wide, with the menu open.</figcaption></figure>' % option_c(phone=True)
         + '</div>')
    return intro + a + b + c


def compare():
    return logo.rec([
        ('Already the same in all three', 'Content fills the width beside the navigation. The links are grouped under small headings, each with an icon. The title sits on a rule.'),
        ('Page title', '<b>A</b> greets the person by first name, with a line of help under it. <b>B</b> and <b>C</b> show the word Home alone.'),
        ('What leads the page', '<b>A</b>: a setup list with a progress bar. <b>B</b>: the same three steps as plain numbered rows. <b>C</b>: a notice bar, then a strip of three equal buttons.'),
        ('Help text', '<b>A</b> shows a line under every step. <b>B</b> and <b>C</b> fold it behind a "?" and a closed "About this page" card.'),
        ('What is shown below', '<b>A</b>: two cards that explain what will appear. <b>B</b>: two short cards naming the step that switches each on. <b>C</b>: a card of three key figures, each marked as not existing yet, then the two short cards.'),
        ('Filled button', 'One in each: on the next step in <b>A</b> and <b>B</b>, on the notice bar in <b>C</b>.'),
        ('On a phone', '<b>A</b> shows the navigation above the page, as approved. <b>B</b> and <b>C</b> fold it into a menu button, drawn open here. The fold is already agreed for A as well.'),
        ('How big a change', '<b>B</b> is a small one: less text, shorter cards. <b>C</b> changes what the page is made of.'),
        ('Risk', '<b>C</b> shows three empty figures to a person who has entered nothing. It looks most like the current app and says the least on a first visit.'),
    ])


def measurements():
    return logo.rec([
        ('Button column in B', '%d pixels wide on a wide screen. On a phone each button takes the full width under its text.' % ACTION_W),
        ('Navigation link', '40 pixels tall in the column and %d in the phone menu, with a 16 pixel icon and 12 pixels between icon and label.' % FIELD_H),
        ('Group heading', '12 pixel capitals, weight 600, with wide letter spacing.'),
        ('The "?"', 'A circle %d pixels across in an area %d pixels square. Its note is 260 pixels wide and floats above the page.' % (Q_DOT, Q_BOX)),
        ('First actions strip in C', '12 pixels of padding, three equal buttons %d pixels tall, 8 pixels apart.' % FIELD_H),
        ('Key figures card in C', '16 pixels of padding. Labels are 12 pixel capitals. The empty value is 16 pixels in a dashed box.'),
        ('Everything else', 'As on <a href="3-information-entry.html#measurements">entering your information</a>.'),
    ])


def contrast():
    rows = [('Group heading on the navigation', MUTED, WHITE, 4.5), ('A navigation link and its icon', MUTED, WHITE, 4.5),
            ('The current link on its filled row', TEXT, '#f1f5f9', 4.5), ('The words First actions on the tinted strip', PURPLE, TINT, 4.5),
            ('The edge of a button against the tinted strip', FIELD_EDGE, TINT, 3), ('Button text on white', TEXT, WHITE, 4.5),
            ('The words No figure yet on a card', '#475467', WHITE, 4.5), ('White text on the filled button', WHITE, PURPLE, 4.5),
            ('The open "?" and its ring on white', BLUE, WHITE, 4.5)]
    out = []
    for name, a, b, need in rows:
        c = logo.contrast(a, b)
        ok = c >= need
        out.append((name, '<b class="%s" data-contrast="%s,%s">%s to 1. %s</b> It needs %s to 1.' % ('d-yes' if ok else 'd-no', a, b, logo.n(c), 'Passes.' if ok else 'Fails.', logo.n(need))))
    return '<p style="margin:0 0 8px">Each pairing is worked out from its two colors.</p>' + logo.rec(out)


def actions():
    return '<p style="margin:0 0 8px">Every option leads to the same three setup steps. None is a dead end.</p>' + entry.ways_out(PAGE_NO)


def question():
    return '<div class="d-grid">' + logo.q(35, 'Which first-visit Home?',
        ['Keep the approved screen. Only the agreed redraw is done: the centered logo and the folded phone menu.',
         'The lighter step: the title alone, plain numbered rows, help folded away, shorter cards.',
         'The fuller step: a notice bar, a strip of first actions and a card of key figures.'],
        'b, on December 22, 2026, with three things removed: the count of steps, the two cards under the list, and the About card. The suggestion was a or b. The approved screen already follows the current app in its width, its grouped navigation and its title. B only trims its text. '
        'C looks most like the current app, but most of it is empty until a person has entered something. It suits Home after setup better than a first visit.', 'b') + '</div>'


# ---------------------------------------------------------------- the option the owner chose: B, with three things removed

CHOSEN_PAGE = '2'
CHOSEN_HELP = 'Each step switches on a page: step 2 Savings, step 3 Goals. A saved step can be changed.'


def chosen(done=0, phone=False, opened=False):
    """The chosen first-visit Home: the title, the Set up heading with its "?", and three numbered rows. Nothing else."""
    out = []
    for i, title in enumerate(STEP_TITLES):
        action = STEPS[i][0]
        if i < done:
            out.append('<div class="item"><div class="txt"><p class="tt">%d. %s</p></div><span class="good">%sDone</span><span class="btn">Change</span></div>' % (i + 1, title, entry.TICK))
        elif i == done:
            out.append('<div class="item nx" aria-current="step"><div class="txt"><p class="tt">%d. %s</p></div><span class="btn pri">%s</span></div>' % (i + 1, title, action))
        else:
            out.append('<div class="item"><div class="txt"><p class="tt">%d. %s</p></div><span class="btn">%s</span></div>' % (i + 1, title, action))
    tip = '<span class="tipf"><span>%s</span><span class="btn">Close</span></span>' % CHOSEN_HELP if opened else ''
    mark = '<span class="q%s" role="img" aria-label="More about setup"><i>?</i>%s</span>' % (' open' if opened else '', tip)
    body = ('<div class="full"><div class="head"><h3 class="w">Home</h3></div>'
            '<div class="setup"><div class="sethead"><span style="display:flex;align-items:center;gap:4px">Set up%s</span></div>%s</div></div>' % (mark, ''.join(out)))
    leads = [('Change', 'that step, opened with its saved values')] if done else []
    for i in range(done, 3):
        where = 'setup step %d' % (i + 1)
        leads.append((STEPS[i][0], where))
    leads.append(('Close', 'the same Home, with the note closed') if opened else ('The ?', 'the same Home, with a short note floating over it'))
    name = ('Home on a first visit, as chosen' if done == 0 else 'Home with %d of 3 steps done, as chosen' % done)
    name += (', on a phone with the menu open' if phone else '') + (', with the note open' if opened else '')
    return shell(body, name, leads, phone, CHOSEN_PAGE, done)


def proposed():
    points = logo.ul([
        'The owner chose this from three options on December 22, 2026, and approved it the same day.',
        'What is left: the title, the Set up heading with its "?", and the three numbered steps. One button is filled.',
        'The step to do has a thicker purple outline and the one filled button. It carries no tag. A screen reader hears it named as the current step.',
        'A finished step shows the word Done with a tick, and a Change button.',
        'Nothing is typed on Home. Each button opens that step\'s own form, which has its own Save button. The first form is drawn below.',
        'Steps 1 and 2 are needed. Step 3, the goal, can be skipped on its form.',
        'All explanation sits behind the "?". Its note floats over the page and moves nothing.',
        'The space under the list is empty on a wide screen. It is drawn as it will look, and nothing is added to fill it.',
        'When the third step is saved or skipped, this screen is replaced by <a href="4-home-set-up.html">Home once set up</a>. There is no state with all three steps ticked.',
    ])
    return (points + '<div class="e-frames">'
            + '<figure class="e-fig o-frame">%s<figcaption>The first visit, on a wide screen. Step 1 is the current step: it has the outline and the filled button.</figcaption></figure>' % chosen()
            + '<figure class="e-fig o-frame">%s<figcaption>With the "?" open. Two short sentences, and a Close button.</figcaption></figure>' % chosen(opened=True)
            + '<figure class="e-fig o-frame">%s<figcaption>After step 1. It shows Done and can be changed, and the household name now shows in the top bar. Step 2 is the current step.</figcaption></figure>' % chosen(done=1)
            + '<figure class="e-fig o-frame">%s<figcaption>After step 2. Savings is switched on, so its label is gone from the navigation. Step 3 is the current step. Saving or skipping it on its form opens Home once set up.</figcaption></figure>' % chosen(done=2)
            + '<figure class="e-fig o-frame">%s<figcaption>On a phone, 390 pixels wide, with the menu open. Each button takes the full width under its step. The menu leads to Savings or Goals, to Settings, and through Sign out to the sign-in screen.</figcaption></figure>' % chosen(phone=True)
            + '</div><h3 class="e-h">Where a step\'s button leads</h3>'
            '<p style="margin:0">Each step opens its own form. This is the form behind step 1, as approved on <a href="3-information-entry.html#mockups">entering your information</a>. '
            '<b>Save and continue</b> saves the step and opens the next one. <b>Cancel</b> returns to Home with nothing saved. Step 3 also has <b>Skip for now</b>.</p><div class="e-frames">'
            + '<figure class="e-fig o-frame">%s<figcaption>The form behind "Name your household", which is setup step 1. Setup step 2 and setup step 3 have the same shape and are drawn on entering your information. Its navigation is in the earlier style and is redrawn with the other mockups.</figcaption></figure>'
            % entry.frame(entry.step(1), 'Name your household', entry.STEP1, 'Save and continue', [('Save and continue', 'step 2'), ('Cancel', 'Home, with nothing saved')], CHOSEN_PAGE)
            + '</div><h3 class="e-h">Where each button leads</h3>' + entry.ways_out(CHOSEN_PAGE)
            + '<h3 class="e-h">What it changed elsewhere</h3>' + logo.rec([
                ('Entering your information', 'Its drawing of Home with one step done is redrawn to match, and its wording now says "the current step".'),
                ('Home once set up', 'Nothing. It replaces this screen when setup ends, as before.'),
                ('Sign-in', 'Nothing. Its welcome screen still leads to step 1.'),
                ('The screen as it was', 'Kept as option A on <a href="home-first-visit-options.html">the options page</a>.'),
                ('Still to do', 'The help line under the field on each form could move behind a "?". It belongs with the redraw of those forms.'),
            ]))
