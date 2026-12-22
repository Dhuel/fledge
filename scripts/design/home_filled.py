# Builds the blocks for screen 5, "Home with everything entered".
# It reuses the app frame, the placeholders and the measured sizes of screens 3 and 4.
import logo_usage as logo
import screen_entry as entry
from screen_entry import ph, fig, shell, ways_out, FIELD_H, TEXT, WHITE, MUTED, PURPLE, GREEN, PAGE, FIELD_EDGE, LINE, BLUE

PAGE_NO = '5'
AMBER = '#b45309'                               # the lock on the refused screen already uses it
Q_BOX = 44                                      # the area a finger or a key reaches
Q_DOT = 20                                      # the circle that is drawn

CSS = '''
.mk-entry .tile .kq{display:flex;align-items:center;justify-content:space-between;gap:4px;min-height:24px}
.mk-entry .q{width:%(qbox)dpx;height:%(qbox)dpx;margin:-10px -12px -10px 0;display:inline-flex;align-items:center;justify-content:center;flex:none}
.mk-entry .q i{width:%(qdot)dpx;height:%(qdot)dpx;border:1px solid %(edge)s;border-radius:50%%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;line-height:1;font-weight:600;color:%(muted)s;background:#fff}
.mk-entry .q.open i{border-color:%(blue)s;color:%(blue)s;box-shadow:0 0 0 2px %(blue)s}
.mk-entry .tip{border:1px solid %(edge)s;border-radius:6px;background:#fff;box-shadow:0 4px 12px rgba(0,0,0,.12);padding:12px;display:flex;flex-direction:column;gap:8px;font-size:14px;line-height:20px}
.mk-entry .tip .btn{align-self:flex-start}
.mk-entry .sech .cnt{font-size:12px;line-height:16px;font-weight:600;color:%(muted)s;margin-right:auto;padding-left:8px}
.mk-entry .tag{display:inline-flex;align-items:center;gap:6px;min-height:24px;border:1px solid %(edge)s;border-radius:6px;background:#fff;padding:2px 8px;font-size:12px;line-height:16px;font-weight:600;color:%(muted)s;white-space:nowrap}
.mk-entry .tag svg{width:14px;height:14px;flex:none}
.mk-entry .tag.ok{border-color:%(green)s;color:%(green)s}
.mk-entry .tag.late{border-color:%(amber)s;color:%(amber)s}
.mk-entry .row .head{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
''' % dict(qbox=Q_BOX, qdot=Q_DOT, edge=FIELD_EDGE, muted=MUTED, blue=BLUE, green=GREEN, amber=AMBER)

HELP = {
    'total': 'The latest amount of every open saving, added up.',
    'needed': 'For each goal, its target less what its savings hold. A goal that is reached adds nothing.',
    'updated': 'The most recent time anyone in the household entered a balance.',
}


def q(open_=False):
    """The "?" control: a small circle inside an area 44 pixels square. It opens on tap, on Enter or Space, and on hover."""
    return '<span class="q%s" role="img" aria-label="More about this figure"><i>?</i></span>' % (' open' if open_ else '')


def tile(label, value, note, opened=''):
    tip = '<div class="tip"><span>%s</span><span class="btn">Close</span></div>' % opened if opened else ''
    return ('<div class="tile"><span class="kq"><span class="k">%s</span>%s</span><span class="v">%s</span><span class="s">%s</span>%s</div>'
            % (label, q(bool(opened)), value, note, tip))


def tiles(opened=''):
    return ('<div class="tiles">'
            + tile('Total saved', ph('amount'), 'across %s' % ph('number of savings'), HELP['total'] if opened == 'total' else '')
            + tile('Still needed for goals', ph('amount'), 'across %s' % ph('number of goals'))
            + tile('Last updated', ph('date'), 'by %s' % ph('name')) + '</div>')


def saving(goal=True):
    counts = 'Counts toward %s.' % ph('goal name') if goal else 'Counts toward no goal.'
    return ('<div class="row"><div class="txt"><b>%s</b><span>%s</span><span class="fine">Updated %s by %s. %s</span></div>'
            '<span class="btn">Update balance</span><span class="btn">Edit saving</span></div>'
            % (ph('saving name'), ph('amount'), ph('date'), ph('name'), counts))


def goal(state='going'):
    """One goal row. `state` is going, reached, late or bare (no saving counts toward it yet)."""
    tag = {'going': '',
           'reached': '<span class="tag ok">%sReached</span>' % entry.TICK,
           'late': '<span class="tag late">%sPast its date</span>' % entry.WARN,
           'bare': '<span class="tag">No saving yet</span>'}[state]
    bar = '<div class="track" role="img" aria-label="How far along the goal is. The bar is drawn empty because no figure is invented."></div>'
    if state == 'bare':
        line = 'Needs %s, by %s. Pick the savings that count toward it.' % (ph('target amount'), ph('target date'))
    elif state == 'reached':
        line = '%s saved of %s. Reached on %s.' % (ph('amount'), ph('target amount'), ph('date'))
    else:
        line = '%s saved of %s, by %s. %s still needed.' % (ph('amount'), ph('target amount'), ph('target date'), ph('amount'))
    return ('<div class="row"><div class="txt"><span class="head"><b>%s</b>%s</span>%s<span class="fine">%s</span></div><span class="btn">Edit goal</span></div>'
            % (ph('goal name'), tag, bar, line))


def home(phone=False, opened=''):
    """Home when a household has entered everything it can: a name, several savings and several goals."""
    savings = ('<div class="secb"><div class="sech">Savings<span class="cnt">%s</span><span class="btn pri">Add a saving</span></div>%s%s%s</div>'
               % (ph('number'), saving(), saving(), saving(goal=False)))
    goals = ('<div class="secb"><div class="sech">Goals<span class="cnt">%s</span><span class="btn">Add a goal</span></div>%s%s%s%s</div>'
             % (ph('number'), goal('going'), goal('reached'), goal('late'), goal('bare')))
    body = ('<div><h3 class="w">Home</h3><p class="sub">%s</p></div><div class="wide">%s%s%s</div>'
            % (ph('household name'), tiles(opened), savings, goals))
    leads = [('Add a saving', 'the saving form'), ('Update balance', 'the balance form for that saving'),
             ('Edit saving', 'the saving form with its saved values'), ('Add a goal', 'the goal form'),
             ('Edit goal', 'the goal form with its saved values')]
    if opened:
        leads.append(('Close', 'the same Home, with the note closed'))
        name = 'Home with everything entered, with a note open'
    else:
        leads.append(('The ? beside a figure', 'the same Home, with a short note open under that figure'))
        name = 'Home with everything entered'
    return shell(body, PAGE_NO, name, leads, phone, household=True)


def mockups():
    points = logo.ul([
        'This is Home once a household has entered everything it can: its name, several savings and several goals.',
        'It is the approved Home with more rows. The tiles, their order and the one filled button are unchanged.',
        'A saving shows its name, its amount, who updated it and when, and the goal it counts toward, if any.',
        'A goal shows one of four states: under way, reached, past its date, or with no saving counted yet. Each state is written in words, with an icon.',
        'Each tile has a "?" that opens one short sentence about its figure. The screen itself carries no explanation.',
        'Each section says how many items it holds.',
        'Every figure is a dashed box. Nothing is invented, so every progress bar is drawn empty.',
    ])
    return (points + '<div class="e-frames">'
            + fig(home(), 'Home with everything entered, on a wide screen. Three savings, one of them counting toward no goal. Four goals, one in each state.')
            + fig(home(phone=True), 'The same on a phone, 390 pixels wide. The tiles sit two to a row, and each row\'s buttons move under its text.')
            + fig(home(opened='total'), 'With the "?" beside Total saved open. The note sits under its figure and closes with its own button, the Escape key, or a tap outside it.')
            + '</div>')


def actions():
    return ('<p style="margin:0 0 8px">Everything a person can do here, and where each leads. Each form is drawn on '
            '<a href="3-information-entry.html#mockups">entering your information</a>, and each returns to Home.</p>' + ways_out(PAGE_NO))


def scope():
    return logo.rec([
        ('Drawn now', 'Home with every kind of data present, wide and on a phone, and one note open.'),
        ('Next on this record', 'Home with some of it missing, such as savings but no goal. Then Home with many savings and goals.'),
        ('After that', 'How a person closes a saving or a goal from Home, and gets back.'),
        ('Not on this record', 'The Savings, Goals and Settings pages, and exporting or deleting a household\'s records. Question Q31 asks whether they come before any building.'),
    ])


def measurements():
    return logo.rec([
        ('The "?" control', 'A circle %d pixels across, inside an area %d pixels square that takes the tap or the key.' % (Q_DOT, Q_BOX)),
        ('The note it opens', 'A card under the figure with %d pixels of padding, 14 pixel text and a Close button %d pixels tall.' % (12, FIELD_H)),
        ('State label on a goal', '12 pixel text, weight 600, in a box 24 pixels tall, with a 14 pixel icon.'),
        ('Count beside a section title', '12 pixel text, weight 600.'),
        ('Everything else', 'As on <a href="4-home-set-up.html#measurements">Home once set up</a>.'),
    ])


def contrast():
    rows = [('The "?" and its circle on a card', MUTED, WHITE, 4.5), ('The edge of the "?" against a card', FIELD_EDGE, WHITE, 3),
            ('The open "?" and its ring on a card', BLUE, WHITE, 4.5), ('The word Reached and its tick on a card', GREEN, WHITE, 4.5),
            ('The words Past its date and their icon on a card', AMBER, WHITE, 4.5), ('The count beside a section title', MUTED, WHITE, 4.5),
            ('Text in the note', TEXT, WHITE, 4.5)]
    out = []
    for name, a, b, need in rows:
        c = logo.contrast(a, b)
        ok = c >= need
        out.append((name, '<b class="%s" data-contrast="%s,%s">%s to 1. %s</b> It needs %s to 1.' % ('d-yes' if ok else 'd-no', a, b, logo.n(c), 'Passes.' if ok else 'Fails.', logo.n(need))))
    return '<p style="margin:0 0 8px">Each pairing is worked out from its two colors. The rest are measured on Home once set up.</p>' + logo.rec(out)


def questions():
    return '<div class="d-grid">' + ''.join([
        logo.q(31, 'What is designed before any building starts?',
               ['Home in all its states, on this record. The Savings, Goals and Settings pages follow in sprint 002, while sign-in is built.',
                'Home in all its states, then the Savings, Goals and Settings pages too. Building starts after all of them, which moves it into sprint 002.'],
               'a. Sign-in does not depend on those pages, and Home links to nothing on them that a person needs.'),
        logo.q(32, 'Does each tile get its own "?", as drawn?',
               ['Yes. One short sentence for each figure, opened by tap, key or hover.',
                'One "?" for the whole row of tiles.',
                'None. The figures are clear without it.'],
               'a. Each figure is worked out differently, and one sentence each keeps the screen itself free of explanation.'),
        logo.q(33, 'Which states does a goal show on Home?',
               ['The four drawn: under way, reached, past its date, and no saving counted yet.',
                'Only under way and reached. The other two are left to the Goals page.'],
               'a. Each of the four is a different thing for the person to do next.'),
    ]) + '</div>'


STANDARDS = entry.HOME_STANDARDS + [
    'The screen carries little text. Detail sits behind a "?" that opens on tap, on Enter or Space, and on hover.',
    'A state is written in words with an icon. Color is never the only signal.',
]
