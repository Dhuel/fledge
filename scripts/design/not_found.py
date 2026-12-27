# Builds the blocks for screen 6, "An address that leads nowhere".
# It is what a signed-in person sees at an address with no page, such as a saving or a goal that does not exist.
# The standing rule that no screen is a dead end decides it: the page says what happened and offers a way back.
import logo_usage as logo
import screen_entry as entry
from screen_entry import fig, shell, ways_out, FIELD_H, CARD_MAX, CARD_PAD, TEXT, WHITE, MUTED, PURPLE, PAGE, FIELD_EDGE

PAGE_NO = '6'
TITLE = 'Nothing at this address'
SAYS = 'This address leads to no page in Fledge. Nothing was changed.'
NAME, NAME_SOLO = TITLE, TITLE + ', for a person in no household'

CSS = '''
.mk-entry .said{margin:0;font-size:14px;line-height:20px}
.mk-entry.solo{flex-direction:column;align-items:center;justify-content:center;gap:24px;padding:48px 16px}
'''


def card(button):
    return '<div class="card"><p class="said">%s</p><div class="acts"><span class="btn pri">%s</span></div></div>' % (SAYS, button)


def inside(phone=False):
    """For a member of a household: the app frame stays, with no page marked as the current one."""
    body = '<div class="full"><div class="head"><h3 class="w">%s</h3></div>%s</div>' % (TITLE, card('Go to Home'))
    return shell(body, PAGE_NO, NAME, [('Go to Home', 'Home')], phone, household=True, current=None)


def solo(phone=False):
    """For a signed-in person in no household: no navigation, because no page of the app is open to them."""
    return ('<div class="d-frame"%s inert><div class="mk-entry solo%s">%s<h3 class="w" style="text-align:center">%s</h3>%s</div></div>'
            % (entry.attrs(PAGE_NO, NAME_SOLO, [('Sign out', 'the sign-in screen')]), ' phone' if phone else '', logo.lockup_html(), TITLE, card('Sign out')))


HOME_LINK = 'Home is drawn on <a href="4-home-set-up.html">Home once set up</a> and on <a href="2-home-first-visit.html">the first-visit Home</a>.'
SIGN_LINK = 'The sign-in screen is drawn on <a href="1-sign-in.html">the sign-in screens</a>.'


def mockups():
    points = logo.ul([
        'A signed-in person can reach an address with no page: a mistyped address, or a saving or a goal that is not in their household.',
        'Today that address shows a bare page from the software underneath, with no way back. This screen replaces it.',
        'One sentence says what happened and that nothing was changed. One filled button leads back.',
        'The same words show whether the item never existed or belongs to another household. The screen never says which.',
        'The navigation stays, with no page marked as the current one. On a phone the menu button says Menu.',
        'Nothing is invented. The household name and the person\'s name are dashed boxes.',
    ])
    return (points + '<div class="e-frames">'
            + fig(inside(), 'For a member of a household, on a wide screen. Go to Home opens Home. The navigation leads to Home, Savings, Goals or Settings, and Sign out to the sign-in screen. ' + HOME_LINK + ' ' + SIGN_LINK)
            + fig(inside(phone=True), 'The same on a phone, 390 pixels wide. The menu button holds the navigation and Sign out.')
            + fig(solo(), 'For a signed-in person in no household. No page of the app is open to them, so the navigation is left out and the one button is Sign out. ' + SIGN_LINK)
            + fig(solo(phone=True), 'The same on a phone, 390 pixels wide.')
            + '</div>')


def actions():
    return '<p style="margin:0 0 8px">Everything a person can do here, and where each leads. Neither screen is a dead end.</p>' + ways_out(PAGE_NO)


def scope():
    return logo.rec([
        ('Covers', 'Every address with no page, for a signed-in person. That includes the balance and edit forms of a saving, and the edit form of a goal, when the item is not found.'),
        ('Does not cover', 'A visitor who is not signed in. Every address sends that visitor to the sign-in screen, as built.'),
        ('A person in no household', 'No known path leads there, because signing in places a person in a household. The second screen exists so that it is not a dead end if it happens.'),
        ('Still to decide', 'Nothing. The wording and the drawings wait for the owner\'s approval with the build they follow.'),
    ])


def measurements():
    return logo.rec([
        ('Title', '30 pixel text on a 36 pixel line, weight 600, as on Home.'),
        ('Card', 'At most %d pixels wide, with %d pixels of padding.' % (CARD_MAX, CARD_PAD)),
        ('The sentence', '14 pixel text on a 20 pixel line.'),
        ('Button', '%d pixels tall. It is the only filled button on the screen.' % FIELD_H),
        ('Without the navigation', 'The logo, the title and the card are centered, 24 pixels apart, with 48 pixels above and below.'),
        ('Everything else', 'As on <a href="3-information-entry.html#measurements">entering your information</a>.'),
    ])


def contrast():
    rows = [('The title on the page', TEXT, PAGE, 4.5), ('The sentence on the card', TEXT, WHITE, 4.5), ('White text on the filled button', WHITE, PURPLE, 4.5),
            ('The filled button against the card', PURPLE, WHITE, 3), ('The menu button\'s edge on white', FIELD_EDGE, WHITE, 3), ('A navigation link', MUTED, WHITE, 4.5)]
    out = []
    for name, a, b, need in rows:
        c = logo.contrast(a, b)
        ok = c >= need
        out.append((name, '<b class="%s" data-contrast="%s,%s">%s to 1. %s</b> It needs %s to 1.' % ('d-yes' if ok else 'd-no', a, b, logo.n(c), 'Passes.' if ok else 'Fails.', logo.n(need))))
    return '<p style="margin:0 0 8px">Each pairing is worked out from its two colors.</p>' + logo.rec(out)


STANDARDS = [
    'Every screen has a way in, something to do and a way out. No screen is a dead end.',
    'The screen does not say whether an item exists in another household.',
    'Text reaches a contrast of at least 4.5 to 1, and color is never the only signal.',
    'Every button is at least 44 pixels tall, and no text is smaller than 12 pixels.',
    'One filled button on the screen.',
    'Nothing shown is invented.',
]
