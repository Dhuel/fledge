# Builds the blocks for the Logo usage record.
# Every measurement is worked out here from the mark's own artwork and the agreed mockups, never typed by hand.
NAVY, PURPLE, LINE = '#24324a', '#7e22ce', '#d9e0ea'
WHITE, PAGE, TEXT, MUTED, TINT = '#ffffff', '#f6f8fb', '#172033', '#667085', '#f3e8ff'
DECIDED = 'December 21, 2026'
APPROVED = ['variants', 'files', 'icons', 'placement', 'misuse', 'contrast']                        # sections 2 to 7 the owner has approved, by anchor

# The mark as first drawn: a 64 unit box, a half circle for the nest and an ellipse for the egg.
BOX = 64
NEST_CX, NEST_CY, NEST_R, WEIGHT = 32, 36, 24, 6
EGG_CX, EGG_CY, EGG_RX, EGG_RY = 32, 26, 10, 13
INK_L = NEST_CX - NEST_R - WEIGHT / 2          # 5
INK_R = NEST_CX + NEST_R + WEIGHT / 2          # 59
INK_T = EGG_CY - EGG_RY                        # 13
INK_B = NEST_CY + NEST_R + WEIGHT / 2          # 63
INK_W, INK_H = INK_R - INK_L, INK_B - INK_T    # 54 by 50
LOW = (INK_T + INK_B) / 2 - BOX / 2            # 6 units below the middle of the box
EVEN = (BOX - INK_H) / 2                       # space above and below once centered

# The tile and the name beside it, as the agreed mockups draw them.
TILE, RADIUS, MARKBOX = 40, 8, 22
GAP, NAME_PX, NAME_LINE, SUB_PX, SUB_LINE = 12, 14, 20, 12, 16
SHARE = MARKBOX / TILE                         # 0.55
SMALL = 0.75                                   # share of the tile the mark fills in the small drawing
SMALL_FROM, SMALL_TO = 16, 23
CLEAR = 0.25                                   # clear space, as a share of the tile's side
ADAPTIVE = 0.5                                 # share of an adaptive icon the mark box fills
SAFE = 0.8                                     # the safe circle of an adaptive icon, as a share of its side
FONT = 'font-family="Inter,Arial,sans-serif"'


def n(x):
    return ('%.1f' % x).rstrip('0').rstrip('.')


def even(x):
    return int(2 * int(x / 2 + 0.5))


def share_for(px):
    return SMALL if px <= SMALL_TO else SHARE


def mark_px(px):
    return even(px * share_for(px))


def lum(hex_):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (int(hex_[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def ratio(a, b):
    """A stated contrast figure, carrying its two colors so the design check can recalculate it."""
    return '<span data-contrast="%s,%s">%s to 1</span>' % (a, b, n(contrast(a, b)))


def art(color, centered=True):
    dy = -LOW if centered else 0
    return ('<g fill="none" stroke="%s" stroke-width="%d" stroke-linecap="round">'
            '<path d="M%d %s A%d %d 0 0 0 %d %s"/><ellipse cx="%d" cy="%s" rx="%d" ry="%d" fill="%s" stroke="none"/></g>'
            % (color, WEIGHT, NEST_CX - NEST_R, n(NEST_CY + dy), NEST_R, NEST_R, NEST_CX + NEST_R, n(NEST_CY + dy),
               EGG_CX, n(EGG_CY + dy), EGG_RX, EGG_RY, color))


def mark_svg(color, px, centered=True):
    return '<svg viewBox="0 0 %d %d" width="%s" height="%s" aria-hidden="true">%s</svg>' % (BOX, BOX, n(px), n(px), art(color, centered))


def tile_g(x, y, side, fill=PURPLE, ink=WHITE, share=None, radius=None, centered=True):
    share = SHARE if share is None else share
    radius = side * RADIUS / TILE if radius is None else radius
    box = side * share
    off = (side - box) / 2
    return ('<rect x="%s" y="%s" width="%s" height="%s" rx="%s" fill="%s"/><svg x="%s" y="%s" width="%s" height="%s" viewBox="0 0 64 64">%s</svg>'
            % (n(x), n(y), n(side), n(side), n(radius), fill, n(x + off), n(y + off), n(box), n(box), art(ink, centered)))


def lockup_g(x, y, with_line=True):
    out = tile_g(x, y, TILE) + '<text x="%d" y="%d" %s font-size="%d" font-weight="600" fill="%s">Fledge</text>' % (
        x + TILE + GAP, y + (17 if with_line else 25), FONT, NAME_PX, TEXT)
    if with_line:
        out += '<text x="%d" y="%d" %s font-size="%d" fill="%s">Savings and goals</text>' % (x + TILE + GAP, y + 33, FONT, SUB_PX, MUTED)
    return out


def tile_html(px, share=None, fill=PURPLE, ink=WHITE, centered=True, exact=False):
    share = share_for(px) if share is None else share
    box = px * share if exact else even(px * share)
    return ('<span style="width:%dpx;height:%dpx;border-radius:%spx;background:%s;display:inline-flex;align-items:center;justify-content:center;flex:none">%s</span>'
            % (px, px, n(px * RADIUS / TILE), fill, mark_svg(ink, box, centered)))


def lockup_html():
    return ('<span style="display:inline-flex;align-items:center;gap:%dpx">%s<span style="display:flex;flex-direction:column">'
            '<span style="font-size:%dpx;line-height:%dpx;font-weight:600;color:%s">Fledge</span>'
            '<span style="font-size:%dpx;line-height:%dpx;color:%s">Savings and goals</span></span></span>'
            % (GAP, tile_html(TILE), NAME_PX, NAME_LINE, TEXT, SUB_PX, SUB_LINE, MUTED))


def fig(svg, caption, cls=''):
    return '<figure class="l-fig%s">%s<figcaption>%s</figcaption></figure>' % (' ' + cls if cls else '', svg, caption)


def rec(rows):
    return '<dl class="d-rec">' + ''.join('<div><dt>%s</dt><dd>%s</dd></div>' % r for r in rows) + '</dl>'


def ul(items):
    return '<ul style="margin:0;padding-left:18px">%s</ul>' % ''.join('<li>%s</li>' % i for i in items)


def h(text):
    return '<h3 class="l-h">%s</h3>' % text


OPTIONS = {}                                   # answered questions, by number, shown together lower on the page


def q(num, title, options, note, decided=None):
    items = ''.join('<li><b>%s.</b> %s</li>' % (chr(97 + i), o) for i, o in enumerate(options))
    badge = '<span class="d-badge d-done">Chosen: %s</span>' % decided if decided else '<span class="d-badge d-open">Open</span>'
    lead = 'Chosen' if decided else 'Suggested'
    return '<div class="d-q"><h3><span class="d-num">Q%d</span>%s %s</h3><ul>%s</ul><p><b>%s:</b> %s</p></div>' % (num, title, badge, items, lead, note)


# ---------------------------------------------------------------- section 1

def grid_figure(centered):
    lines = ''.join('<path d="M%d 0V64M0 %dH64" stroke="%s" stroke-width="0.25"/>' % (v, v, LINE) for v in range(0, 65, 8))
    label = '%s font-size="2.6" fill="%s"' % (FONT, NAVY)
    top = EVEN if centered else INK_T
    mid = BOX / 2 if centered else BOX / 2 + LOW
    below = EVEN if centered else BOX - INK_B
    svg = ('<svg viewBox="-13 -6 90 78" role="img" aria-label="%s" class="l-big">'
           '<rect x="0" y="0" width="64" height="64" fill="#fff" stroke="%s" stroke-width="0.4"/>%s%s'
           '<rect x="%s" y="%s" width="%s" height="%s" fill="none" stroke="%s" stroke-width="0.4" stroke-dasharray="1.5 1"/>'
           '<path d="M0 32H64" stroke="#667085" stroke-width="0.3" stroke-dasharray="1 1"/>'
           '<path d="M%s %sH%s" stroke="%s" stroke-width="0.3"/>'
           '<text x="32" y="-2" text-anchor="middle" %s>64 units</text>'
           '<text x="32" y="%s" text-anchor="middle" %s>%s wide</text>'
           '<text x="-1.5" y="33" text-anchor="end" %s>middle</text>'
           '%s'
           '<text x="32" y="70" text-anchor="middle" %s>%s above, %s below, %s each side</text></svg>'
           % ('The centered mark on its 64 unit grid' if centered else 'The mark as first drawn on its 64 unit grid, with the area the drawing covers outlined',
              LINE, lines, art(NAVY, centered), n(INK_L), n(top), n(INK_W), n(INK_H), PURPLE,
              n(INK_L), n(mid), n(INK_R), PURPLE, label, n(top - 1.5), label, n(INK_W), label,
              '' if centered else '<text x="65.5" y="%s" %s>%s low</text>' % (n(mid + 1), label, n(LOW)),
              label, n(top), n(below), n(INK_L)))
    return fig(svg, 'The master drawing, centered. This is the one every file is exported from.' if centered
               else 'The mark as it was first drawn. The dashed box is the area the drawing covers.')


def tile_figure():
    pad = (TILE - MARKBOX) / 2
    label = '%s font-size="2" fill="%s"' % (FONT, NAVY)
    svg = ('<svg viewBox="-9 -6 58 54" role="img" aria-label="The logo tile with its corner size, the box the mark sits in and the padding around it" class="l-big">'
           '%s<rect x="%s" y="%s" width="%d" height="%d" fill="none" stroke="#fff" stroke-width="0.25" stroke-dasharray="1 0.8"/>'
           '<text x="20" y="-2" text-anchor="middle" %s>tile: %d, corner: %d</text>'
           '<text x="20" y="45" text-anchor="middle" %s>mark box: %d, padding: %s each side</text></svg>'
           % (tile_g(0, 0, TILE), n(pad), n(pad), MARKBOX, MARKBOX, label, TILE, RADIUS, label, MARKBOX, n(pad)))
    return fig(svg, 'The tile, in pixels at its usual size. The dashed line is the box the mark sits in.')


def clear_figure():
    c = TILE * CLEAR
    label = '%s font-size="2" fill="%s"' % (FONT, NAVY)
    svg = ('<svg viewBox="-14 -14 68 70" role="img" aria-label="The logo tile with clear space of one quarter of its side marked on every side" class="l-big">'
           '<rect x="%s" y="%s" width="%s" height="%s" fill="%s" stroke="%s" stroke-width="0.25" stroke-dasharray="1 0.8"/>%s'
           '<text x="20" y="%s" text-anchor="middle" %s>%s</text>'
           '<text x="20" y="54" text-anchor="middle" %s>clear space: one quarter of the tile, on every side</text></svg>'
           % (n(-c), n(-c), n(TILE + 2 * c), n(TILE + 2 * c), TINT, PURPLE, tile_g(0, 0, TILE), n(-c / 2 + 0.7), label, n(c), label))
    return fig(svg, 'Clear space. Nothing else enters the tinted area.')


def size_row(first):
    cells = []
    for px in (16, 24, 32, 40, 64):
        if first:
            line = WEIGHT / BOX * px * SHARE
            cells.append('<div class="l-size">%s<b>%d px</b><span>line %s px</span></div>' % (tile_html(px, SHARE, centered=False, exact=True), px, n(line)))
        else:
            line = WEIGHT / BOX * mark_px(px)
            kind = 'small drawing' if px <= SMALL_TO else 'standard drawing'
            cells.append('<div class="l-size">%s<b>%d px</b><span>%s, line %s px</span></div>' % (tile_html(px), px, kind, n(line)))
    return '<div class="l-sizes">%s</div>' % ''.join(cells)


def section_one():
    pad = (TILE - MARKBOX) / 2
    low_px = LOW / BOX * MARKBOX
    line16 = WEIGHT / BOX * 16 * SHARE
    line24 = WEIGHT / BOX * 24 * SHARE
    measured = rec([
        ('Drawing grid', '%d by %d units' % (BOX, BOX)),
        ('Nest', 'A half circle of radius %d, with a line %d units thick and rounded ends' % (NEST_R, WEIGHT)),
        ('Egg', 'An ellipse %d units wide and %d tall' % (2 * EGG_RX, 2 * EGG_RY)),
        ('Area the drawing covers', '%s units wide and %s tall' % (n(INK_W), n(INK_H))),
        ('Space left in the grid', '%s above, %s below, %s on each side' % (n(INK_T), n(BOX - INK_B), n(INK_L))),
        ('Tile', '%d pixels square, with corners of %d pixels: one fifth of its side' % (TILE, RADIUS)),
        ('Mark inside the tile', 'A box of %d pixels, which is %d percent of the tile, with %s pixels of padding on each side' % (MARKBOX, round(100 * SHARE), n(pad))),
    ])
    rules = rec([
        ('Master drawing', 'Centered in its %d unit grid, with %s units of space above and below and %s on each side.' % (BOX, n(EVEN), n(INK_L))),
        ('Tile', 'Corners are one fifth of the side. The mark box is %d percent of the side.' % round(100 * SHARE)),
        ('Whole pixels', 'The mark box is rounded to an even number of pixels, so the padding is the same whole number on every side.'),
        ('Clear space', 'One quarter of the tile\'s side on every side: %s pixels around a %d pixel tile.' % (n(TILE * CLEAR), TILE)),
        ('Smallest size', '%d pixels. From %d to %d pixels the small drawing is used, where the mark fills three quarters of the tile.' % (SMALL_FROM, SMALL_FROM, SMALL_TO)),
    ])
    OPTIONS[1] = ''.join([
        q(12, 'Should the drawing be centered in its grid?',
          ['Move the drawing up %s units, so the space above and below is equal. Every export then centers without a nudge.' % n(LOW),
           'Leave it, and nudge it by hand wherever it is placed.'],
          'a, on %s. One corrected master is simpler than a correction in every file.' % DECIDED, 'a'),
        q(13, 'How is the tile sized?',
          ['Keep the proportions in use: corners one fifth of the side, and the mark box %d percent of the side.' % round(100 * SHARE),
           'Make the mark larger in the tile, at about two thirds of the side.'],
          'a, on %s. Every mockup already uses it, and stating it as a proportion lets it scale.' % DECIDED, 'a'),
        q(14, 'How much clear space does the tile need?',
          ['One quarter of the tile\'s side on every side: %s pixels around a %d pixel tile.' % (n(TILE * CLEAR), TILE),
           'One half of the tile\'s side on every side: %s pixels around a %d pixel tile.' % (n(TILE / 2), TILE)],
          'a, on %s. It keeps the tile clear of text without pushing a header taller on a phone.' % DECIDED, 'a'),
        q(15, 'What happens below 24 pixels?',
          ['Add a small drawing for %d to %d pixels, where the mark fills three quarters of the tile. Its line is %s pixels at 16.' % (SMALL_FROM, SMALL_TO, n(WEIGHT / BOX * 16 * SMALL)),
           'Use one drawing at every size, and never show the tile below 24 pixels. A browser tab icon is 16 pixels, so the tab would need another image.'],
          'a, on %s. The browser tab is the one place the logo is always 16 pixels.' % DECIDED, 'a'),
    ])
    return (
        '<p style="margin:0">The mark was measured as first drawn. The rules below are the result, decided on December 21, 2026.</p>'
        + h('The rules') + rules
        + '<div class="l-figs">' + grid_figure(True) + tile_figure() + clear_figure() + '</div>'
        + h('The tile at real sizes') +
        '<p style="margin:0">Each tile is shown at its true size, drawn by the rules above.</p>' + size_row(False)
        + h('What was measured first') + measured
        + '<div class="l-figs">' + grid_figure(False) + '</div>'
        + ul(['<b>The drawing sat low.</b> It had %s units of space above it and %s below, so its middle was %s units under the middle of the grid. In a %d pixel tile that is about %s pixels.'
              % (n(INK_T), n(BOX - INK_B), n(LOW), TILE, n(low_px)),
              '<b>The line got too thin in small tiles.</b> It was %s pixels at 24 and %s pixels at 16. A line under one pixel looks blurred.' % (n(line24), n(line16))])
        + '<p style="margin:12px 0 0">The first drawing at real sizes, before the rules:</p>' + size_row(True)
        )


# ---------------------------------------------------------------- section 2

def panel(inner, bg, caption, use):
    return ('<div class="l-var"><div class="l-stage" style="background:%s">%s</div><b>%s</b><span>%s</span></div>' % (bg, inner, caption, use))


def section_two():
    on_navy = contrast(PURPLE, NAVY)
    cards = ''.join([
        panel(tile_html(64), WHITE, 'Tile', 'The default. A white mark on a purple tile.'),
        panel(lockup_html(), WHITE, 'Tile with the name', 'For the top of a screen. The name sits to the right of the tile.'),
        panel(tile_html(64, fill=WHITE, ink=PURPLE), NAVY, 'Reversed tile', 'The one to use on a dark background. A purple mark on a white tile.'),
        panel(mark_svg(PURPLE, 56), WHITE, 'Mark alone, purple', 'Only where a tile cannot be used, on a light background.'),
        panel(mark_svg(WHITE, 56), NAVY, 'Mark alone, white', 'Only where a tile cannot be used, on a dark background.'),
        panel(mark_svg('#000000', 56), WHITE, 'Mark alone, one color', 'For print in a single ink, and for icons the system tints itself.'),
    ])
    lockup = rec([
        ('Gap', '%d pixels between the tile and the name at a %d pixel tile: three tenths of the tile\'s side. It is wider than the clear space of %s pixels.' % (GAP, TILE, n(TILE * CLEAR))),
        ('Name', 'Inter, weight 600, %d pixels on a %d pixel line. Its color is the text color, %s.' % (NAME_PX, NAME_LINE, TEXT)),
        ('Line under the name', 'Optional. Inter, %d pixels on a %d pixel line, in the secondary text color, %s.' % (SUB_PX, SUB_LINE, MUTED)),
        ('Alignment', 'The text block is centered on the tile from top to bottom. The name never sits under the tile.'),
        ('Source', 'These are the values the agreed sign-in and first-visit Home mockups already use.'),
    ])
    OPTIONS[2] = q(16, 'Which logo goes on a dark background?',
        ['The reversed tile: a white tile with a purple mark. It measures %s against navy.' % ratio(WHITE, NAVY),
         'The mark alone in white, with no tile.',
         'The purple tile as it is. It measures %s against navy, under the 3 to 1 a graphic needs.' % ratio(PURPLE, NAVY)],
        'a, on %s. It keeps the tile shape people will know from the app, and it passes the contrast standard.' % DECIDED, 'a')
    dark = rec([
        ('On a dark background', 'Use the reversed tile: a white tile with a purple mark. It measures %s against navy.' % ratio(WHITE, NAVY)),
        ('Never on a dark background', 'The purple tile. It measures %s against navy, under the 3 to 1 a graphic needs.' % ratio(PURPLE, NAVY)),
    ])
    return ('<p style="margin:0">Six versions cover every place the logo appears. The tile is the default, and the others exist for a stated reason.</p>'
            '<div class="l-vars">%s</div>' % cards + h('Light and dark backgrounds') + dark + h('The tile with the name') + lockup)


# ---------------------------------------------------------------- section 3

FILES = [
    ('Master drawing', 'logo-mark.svg', 'SVG', 'Any size', 'Clear', 'The source. Every other file is exported from it, and none is redrawn by hand.'),
    ('Tile', 'logo-tile.svg', 'SVG', '24 pixels and up', 'Purple tile, clear corners', 'The logo inside the app, at the top of each screen and on the sign-in screens.'),
    ('Reversed tile', 'logo-tile-reversed.svg', 'SVG', '24 pixels and up', 'White tile, clear corners', 'The logo on a dark background: a purple mark on a white tile.'),
    ('Small tile', 'logo-tile-small.svg', 'SVG', '%d to %d pixels' % (SMALL_FROM, SMALL_TO), 'Purple tile, clear corners', 'Anywhere the logo is shown under 24 pixels.'),
    ('Browser tab', 'favicon.ico', 'ICO', '16, 32 and 48 pixels in one file', 'Purple tile, clear corners', 'The browser tab, bookmarks and history. The 16 pixel image uses the small drawing.'),
    ('Browser tab, scalable', 'icon.svg', 'SVG', 'Any size', 'Purple tile, clear corners', 'Browsers that accept a scalable tab icon. It uses the small drawing, since a tab shows it at 16 to 32 pixels.'),
    ('iPhone and iPad home screen', 'apple-touch-icon.png', 'PNG', '180 by 180 pixels', 'Purple to every edge, no clear areas', 'The icon when the site is added to a home screen. The system rounds the corners itself.'),
    ('Android home screen', 'icon-192.png, icon-512.png', 'PNG', '192 and 512 pixels square', 'Purple tile, clear corners', 'The icon when the site is installed, and the image on its opening screen.'),
    ('Android adaptive icon', 'icon-maskable-192.png, icon-maskable-512.png', 'PNG', '192 and 512 pixels square', 'Purple to every edge', 'Phones that cut every icon to their own shape. The mark stays inside the safe circle.'),
    ('Android themed icon', 'icon-monochrome-512.png', 'PNG', '512 pixels square', 'Clear', 'Phones that tint icons to match the wallpaper. The mark alone, in one color.'),
    ('Share image', 'share.png', 'PNG', '1200 by 630 pixels', 'The page background color, no clear areas', 'The picture shown when a link to Fledge is posted. It holds the tile with the name, centered.'),
]


def section_three():
    cards = ''.join(
        '<div class="l-file"><b>%s</b><code>%s</code><dl><div><dt>Type</dt><dd>%s</dd></div><div><dt>Size</dt><dd>%s</dd></div><div><dt>Background</dt><dd>%s</dd></div></dl><p>%s</p></div>' % f
        for f in FILES)
    why = rec([
        ('SVG', 'A drawing made of shapes, so it stays sharp at any size and on any screen. Used wherever the place accepts it.'),
        ('PNG', 'A picture made of pixels that keeps flat color exact and allows clear areas. Used where a system asks for a fixed size.'),
        ('ICO', 'One file holding several small pictures. Browsers still ask for it by name for the tab icon.'),
        ('Not used: JPEG', 'It blurs the edge between two flat colors and cannot have clear areas.'),
        ('Sharper screens', 'Inside the app the logo is an SVG, so screens with two or three times the pixels need no extra files.'),
        ('The tile with the name', 'It has no file of its own. It is the tile file with the name set beside it as live text, so the name stays sharp and can be read aloud. The share image is the one place the name is part of a picture.'),
        ('State', 'No file has been exported yet. They are made when the bare app is set up, and each is checked against this list.'),
    ])
    return ('<p style="margin:0">%d files, each with one job. The names are proposed and can change before the files are made.</p>' % len(FILES)
            + '<div class="l-files">%s</div>' % cards + h('Why each file type') + why)


# ---------------------------------------------------------------- section 4

def icon_figure(kind):
    label = '%s font-size="5" fill="%s"' % (FONT, NAVY)
    if kind == 'maskable':
        r = 100 * SAFE / 2
        box = 100 * ADAPTIVE
        off = (100 - box) / 2
        svg = ('<svg viewBox="-4 -12 108 124" role="img" aria-label="An adaptive icon filled with purple to every edge, with its safe circle and the mark box inside it" class="l-big">'
               '<rect width="100" height="100" fill="%s"/><svg x="%s" y="%s" width="%s" height="%s" viewBox="0 0 64 64">%s</svg>'
               '<circle cx="50" cy="50" r="%s" fill="none" stroke="#fff" stroke-width="0.6" stroke-dasharray="2 1.5"/>'
               '<rect x="%s" y="%s" width="%s" height="%s" fill="none" stroke="#fff" stroke-width="0.4" stroke-dasharray="1 1"/>'
               '<text x="50" y="-4" text-anchor="middle" %s>safe circle: %d percent of the side</text>'
               '<text x="50" y="108" text-anchor="middle" %s>mark box: %d percent of the side</text></svg>'
               % (PURPLE, n(off), n(off), n(box), n(box), art(WHITE), n(r), n(off), n(off), n(box), n(box),
                  label, round(100 * SAFE), label, round(100 * ADAPTIVE)))
        return fig(svg, 'Adaptive icon. A phone may cut the picture to any shape that contains the circle.')
    if kind == 'touch':
        box = 100 * mark_px(180) / 180
        off = (100 - box) / 2
        svg = ('<svg viewBox="-4 -12 108 124" role="img" aria-label="The home screen icon for iPhone and iPad, a purple square with square corners" class="l-big">'
               '<rect width="100" height="100" fill="%s"/><svg x="%s" y="%s" width="%s" height="%s" viewBox="0 0 64 64">%s</svg>'
               '<text x="50" y="-4" text-anchor="middle" %s>180 by 180, square corners</text>'
               '<text x="50" y="108" text-anchor="middle" %s>mark box: %d pixels</text></svg>'
               % (PURPLE, n(off), n(off), n(box), n(box), art(WHITE), label, label, mark_px(180)))
        return fig(svg, 'iPhone and iPad. The file has square corners and no clear areas, and the system rounds it.')
    svg = ('<svg viewBox="-4 -12 108 124" role="img" aria-label="The 16 pixel browser tab icon, enlarged, with the small drawing" class="l-big">'
           '%s<text x="50" y="-4" text-anchor="middle" %s>16 by 16, enlarged</text>'
           '<text x="50" y="108" text-anchor="middle" %s>mark box: %d pixels</text></svg>'
           % (tile_g(0, 0, 100, share=mark_px(16) / 16), label, label, mark_px(16)))
    return fig(svg, 'Browser tab. The small drawing, so the line stays over one pixel.')


def section_four():
    rows = []
    for name, px in (('Browser tab', 16), ('Browser tab', 32), ('Browser tab', 48), ('iPhone and iPad', 180), ('Android', 192), ('Android', 512)):
        m = mark_px(px)
        rows.append(('%s, %d pixels' % (name, px),
                     'Mark box %d pixels, padding %d on each side, line %s pixels. %s'
                     % (m, (px - m) // 2, n(WEIGHT / BOX * m), 'Small drawing.' if px <= SMALL_TO else 'Standard drawing.')))
    for px in (192, 512):
        m = even(px * ADAPTIVE)
        rows.append(('Android adaptive, %d pixels' % px,
                     'Mark box %d pixels, padding %d on each side, line %s pixels. Standard drawing, smaller in its square.' % (m, (px - m) // 2, n(WEIGHT / BOX * m))))
    diag = ADAPTIVE * 2 ** 0.5
    old = SHARE * 2 ** 0.5
    facts = ul([
        '<b>The mark sits well inside the safe circle.</b> On an adaptive icon the mark box is %d percent of the side. Its corner to corner width is %d percent, inside the %d percent circle.'
        % (round(100 * ADAPTIVE), round(100 * diag), round(100 * SAFE)),
        '<b>Why it is smaller there.</b> At the usual %d percent the box reached %d percent corner to corner, which left almost no margin. The owner asked for a smaller mark on this icon only.'
        % (round(100 * SHARE), round(100 * old)),
        '<b>No rounded corners are baked into home screen icons.</b> Each system cuts its own shape, so a rounded file would show two edges.',
        '<b>The iPhone icon has no clear areas.</b> The system is expected to fill a clear area with black. See the checks below.',
        '<b>The corner of a tab icon is a whole pixel.</b> One fifth of the side is rounded to the nearest pixel: 3 at 16, 6 at 32 and 10 at 48.',
    ])
    checks = rec([
        ('Adaptive icon safe circle', '<span class="d-yes">Confirmed.</span> The web.dev and MDN guides both give a circle 80 percent of the icon wide.'),
        ('Android sizes', '<span class="d-yes">Confirmed.</span> The web.dev guide asks for at least a 192 pixel icon and a 512 pixel icon.'),
        ('Themed icon', '<span class="d-yes">Confirmed.</span> MDN lists a purpose for icons that the system fills with one color.'),
        ('Share image', '<span class="d-yes">Confirmed.</span> Facebook asks for at least 1200 by 630 pixels.'),
        ('iPhone and iPad size', '<span class="d-no">Partly confirmed.</span> Apple shows 180 by 180 in its own example, and points to its design guidelines for current sizes.'),
        ('iPhone corners and clear areas', '<span class="d-no">Not confirmed.</span> No page read says that the system rounds the corners or fills clear areas with black. Both are tested on a device before the file is made.'),
        ('Browser tab sizes', '<span class="d-no">Different.</span> The one guide read recommends a 32 pixel image, with a 16 pixel image as an option. It does not mention 48 pixels. The owner chose to keep the 48 pixel image.'),
        ('Search results', '<span class="d-yes">Read.</span> Google asks for a square icon and recommends one larger than 48 by 48 pixels for its search results. The scalable tab icon meets that at any size.'),
    ])
    OPTIONS[4] = q(17, 'Does the browser tab file keep a 48 pixel image?',
        ['Keep three images in the file: 16, 32 and 48 pixels.',
         'Keep two: 16 and 32 pixels. No page read asks for 48.'],
        'a, on %s. The owner chose to keep the 48 pixel image, so the file list in section 3 stands as approved.' % DECIDED, 'a')
    return ('<p style="margin:0">Three kinds of icon, each with its own rule. The numbers follow from section 1.</p>'
            '<div class="l-figs">' + icon_figure('tab') + icon_figure('touch') + icon_figure('maskable') + '</div>'
            + h('What each icon must keep') + facts + h('The mark at each icon size') + rec(rows)
            + h('Checked against published guides') +
            '<p style="margin:0 0 8px">The sizes were checked on %s against the guides that web.dev, MDN, Apple, Facebook and Google publish.</p>' % DECIDED
            + checks)


# ---------------------------------------------------------------- section 5

def screen_figure(kind):
    label = '%s font-size="11" fill="%s"' % (FONT, MUTED)
    dim = '%s font-size="11" font-weight="600" fill="%s"' % (FONT, PURPLE)
    if kind == 'signin':
        x = (390 - (TILE + GAP + 110)) / 2
        svg = ('<svg viewBox="0 0 390 250" role="img" aria-label="A sign-in screen with the logo centered above the sign-in card" class="l-wide">'
               '<rect width="390" height="250" fill="%s" stroke="%s"/>%s'
               '<rect x="16" y="112" width="358" height="120" rx="8" fill="#fff" stroke="%s" stroke-dasharray="4 3"/>'
               '<text x="195" y="176" text-anchor="middle" %s>sign-in card</text>'
               '<path d="M195 90V110" stroke="%s"/><text x="203" y="104" %s>24</text>'
               '<path d="M0 132H16" stroke="%s"/><text x="2" y="148" %s>16</text></svg>'
               % (PAGE, LINE, lockup_g(int(x), 48), LINE, label, PURPLE, dim, PURPLE, dim))
        return fig(svg, 'Screens with no navigation, such as sign-in. The logo is centered above the card.', 'l-figwide')
    if kind == 'phone':
        svg = ('<svg viewBox="0 0 390 250" role="img" aria-label="A phone screen with the logo at the top left, above the navigation" class="l-wide">'
               '<rect width="390" height="250" fill="%s" stroke="%s"/><rect width="390" height="140" fill="#fff" stroke="%s"/>%s'
               '<rect x="16" y="84" width="358" height="40" rx="8" fill="none" stroke="%s" stroke-dasharray="4 3"/><text x="195" y="109" text-anchor="middle" %s>navigation</text>'
               '<text x="195" y="200" text-anchor="middle" %s>page</text>'
               '<path d="M0 40H16" stroke="%s"/><text x="2" y="16" %s>16</text><path d="M36 0V20" stroke="%s"/><text x="42" y="14" %s>20</text></svg>'
               % (PAGE, LINE, LINE, lockup_g(16, 20), LINE, label, label, PURPLE, dim, PURPLE, dim))
        return fig(svg, 'A phone, 390 pixels wide. The navigation sits across the top with the logo at its top left.', 'l-figwide')
    svg = ('<svg viewBox="0 0 640 250" role="img" aria-label="A wide screen with the logo at the top left of the navigation column" class="l-wide">'
           '<rect width="640" height="250" fill="%s" stroke="%s"/><rect width="256" height="250" fill="#fff" stroke="%s"/>%s'
           '<rect x="16" y="84" width="224" height="150" rx="8" fill="none" stroke="%s" stroke-dasharray="4 3"/><text x="128" y="164" text-anchor="middle" %s>navigation</text>'
           '<text x="448" y="130" text-anchor="middle" %s>page</text>'
           '<path d="M0 40H16" stroke="%s"/><text x="2" y="16" %s>16</text><path d="M36 0V20" stroke="%s"/><text x="42" y="14" %s>20</text>'
           '<path d="M0 244H256" stroke="%s"/><text x="128" y="240" text-anchor="middle" %s>256</text></svg>'
           % (PAGE, LINE, LINE, lockup_g(16, 20), LINE, label, label, PURPLE, dim, PURPLE, dim, PURPLE, dim))
    return fig(svg, 'A tablet or a desktop. The navigation is a column 256 pixels wide, with the logo at its top left.', 'l-figwide')


def section_five():
    rules = rec([
        ('One logo per screen', 'At the top left of the navigation. On a screen with no navigation it is centered above the card.'),
        ('Size', 'The tile is %d pixels at every screen width, and the name beside it stays %d pixels. The logo does not grow on a wider screen.' % (TILE, NAME_PX)),
        ('Margins', '16 pixels from the left edge and 20 from the top. These are the padding of the navigation, so the tile lines up with the items under it.'),
        ('Above a card', '24 pixels between the logo and the card under it.'),
        ('Link', 'The logo links to Home. Its link area is at least 44 pixels tall, the same standard as every button.'),
        ('Clear space', 'Nothing but the name comes within %s pixels of the tile.' % n(TILE * CLEAR)),
        ('Source', 'The margins, sizes and widths are read from the agreed sign-in and first-visit Home mockups.'),
    ])
    todo = ul([
        'The first-visit Home mockup draws the mark in a 24 pixel box. The rule is %d pixels, so that mockup is redrawn.' % MARKBOX,
        'Every mockup still shows the first drawing of the mark. Each is redrawn with the centered master.',
        'No mockup has been agreed at tablet width. The tablet drawing here follows the rule, and a tablet mockup would confirm it.',
    ])
    return ('<p style="margin:0">Where the logo sits, and how much room it has, at each screen width.</p>'
            '<div class="l-figs l-figs2">' + screen_figure('phone') + screen_figure('wide') + screen_figure('signin') + '</div>'
            + h('The rules') + rules + h('What this shows up') + todo)


# ---------------------------------------------------------------- section 6

# Each picture is a real variant on a real background, with every pairing in it measured.
# (title, background, what is drawn, [(what is measured, color, against, needs)], allowed)
CONTRAST = [
    ('Tile on a white card', WHITE, 'tile', [('The mark against the tile', WHITE, PURPLE, 3), ('The tile against the card', PURPLE, WHITE, 3)], True),
    ('Tile on the page background', PAGE, 'tile', [('The mark against the tile', WHITE, PURPLE, 3), ('The tile against the page', PURPLE, PAGE, 3)], True),
    ('Reversed tile on navy', NAVY, 'reversed', [('The mark against the tile', PURPLE, WHITE, 3), ('The tile against navy', WHITE, NAVY, 3)], True),
    ('Mark alone, purple on white', WHITE, 'mark-purple', [('The mark against white', PURPLE, WHITE, 3)], True),
    ('Mark alone, white on navy', NAVY, 'mark-white', [('The mark against navy', WHITE, NAVY, 3)], True),
    ('Mark alone, one color: black on white', WHITE, 'mark-black', [('The mark against white', '#000000', WHITE, 3)], True),
    ('Tile with the name on a white card', WHITE, 'lockup', [('The name against the card', TEXT, WHITE, 4.5), ('The line under the name against the card', MUTED, WHITE, 4.5)], True),
    ('Tile with the name on the page background', PAGE, 'lockup', [('The name against the page', TEXT, PAGE, 4.5), ('The line under the name against the page', MUTED, PAGE, 4.5)], True),
    ('Purple tile on navy', NAVY, 'tile', [('The mark against the tile', WHITE, PURPLE, 3), ('The tile against navy', PURPLE, NAVY, 3)], False),
]
CONTRAST_COUNT = sum(len(c[3]) for c in CONTRAST)


def section_six():
    draw = {'tile': tile_html(64), 'reversed': tile_html(64, fill=WHITE, ink=PURPLE), 'mark-purple': mark_svg(PURPLE, 56),
            'mark-white': mark_svg(WHITE, 56), 'mark-black': mark_svg('#000000', 56), 'lockup': lockup_html()}
    cards = []
    for title, bg, what, pairs, allowed in CONTRAST:
        lines = []
        for name, a, b, need in pairs:
            c = contrast(a, b)
            ok = c >= need
            lines.append('<li>%s: <b class="%s" data-contrast="%s,%s">%s to 1. %s</b> It needs %s to 1.</li>' % (name, 'd-yes' if ok else 'd-no', a, b, n(c), 'Passes.' if ok else 'Fails.', n(need)))
        head = title if allowed else 'Not allowed: %s' % title[0].lower() + title[1:]
        cards.append('<div class="l-var%s"><div class="l-stage" style="background:%s">%s</div><b>%s</b><ul class="l-meas">%s</ul></div>'
                     % ('' if allowed else ' l-bad', bg, draw[what], head, ''.join(lines)))
    return ('<p style="margin:0">Each picture shows the logo as it is used, on the background it is used on. Under it is the measured contrast of every pairing in the picture.</p>'
            '<div class="l-vars l-cons">%s</div>' % ''.join(cards) +
            '<p style="margin:0 0 8px">A graphic needs at least 3 to 1, and text needs at least 4.5 to 1. The standard is the Web Content Accessibility Guidelines, level AA.</p>'
            '<p style="margin:0">%d pairings are measured, each worked out from its two colors. The one that fails is the reason the reversed tile exists.</p>'
            '<p style="margin:8px 0 0">The one-color mark is shown in black on white, the pairing a single-ink print uses. A system that tints the icon chooses its own colors.</p>' % CONTRAST_COUNT)


# ---------------------------------------------------------------- section 7

def misuse_figure(kind):
    label = '%s font-size="6" fill="%s"' % (FONT, MUTED)
    if kind == 'stretch':
        body = '<g transform="translate(14 20) scale(1.8 0.75)">%s</g>' % tile_g(0, 0, 40)
        text = 'Do not stretch or squash it.'
    elif kind == 'rotate':
        body = '<g transform="rotate(-18 50 35)">%s</g>' % tile_g(30, 15, 40)
        text = 'Do not tilt it.'
    elif kind == 'recolor':
        body = tile_g(30, 15, 40, fill='#15803d')
        text = 'Do not change its colors. Green, amber and red mean status.'
    elif kind == 'crowd':
        body = tile_g(22, 15, 40) + '<text x="65" y="40" %s font-size="12" font-weight="600" fill="%s">Home</text>' % (FONT, TEXT)
        text = 'Do not put anything inside the clear space.'
    elif kind == 'dark':
        body = '<rect width="100" height="70" fill="%s"/>' % NAVY + tile_g(30, 15, 40)
        text = 'Do not put the purple tile on a dark background.'
    elif kind == 'corner':
        body = tile_g(30, 15, 40, radius=20)
        text = 'Do not change the corners or the shape of the tile.'
    elif kind == 'effect':
        body = '<rect x="34" y="20" width="40" height="40" rx="8" fill="#000" opacity="0.35"/>' + tile_g(30, 15, 40) + '<rect x="30" y="15" width="40" height="40" rx="8" fill="none" stroke="%s" stroke-width="2"/>' % NAVY
        text = 'Do not add a shadow, an outline or a glow.'
    elif kind == 'busy':
        stripes = ''.join('<path d="M%d 0L%d 70" stroke="#ffffff" stroke-width="5" opacity="0.45"/>' % (x, x - 30) for x in range(10, 140, 16))
        body = ('<defs><linearGradient id="l-busy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs>'
                '<rect width="100" height="70" fill="url(#l-busy)"/>%s' % stripes + tile_g(30, 15, 40))
        text = 'Do not place it on a photo, a pattern or a gradient.'
    elif kind == 'rearrange':
        body = tile_g(30, 4, 40) + '<text x="50" y="62" text-anchor="middle" font-family="Georgia,Times,serif" font-size="13" font-style="italic" fill="%s">Fledge</text>' % TEXT
        text = 'Do not move the name under the tile, or set it in another typeface.'
    else:
        body = tile_g(30, 15, 40, share=0.9)
        text = 'Do not resize the mark inside the tile.'
    svg = ('<svg viewBox="0 0 100 70" role="img" aria-label="%s" class="l-big"><rect width="100" height="70" fill="#fff"/>%s</svg>' % (text, body))
    return '<figure class="l-fig l-no">%s<figcaption><b>Not allowed.</b> %s</figcaption></figure>' % (svg, text)


MISUSE = ('stretch', 'rotate', 'recolor', 'resize', 'crowd', 'dark', 'corner', 'effect', 'busy', 'rearrange')


def section_seven():
    correct = ('<div class="l-var l-ok"><div class="l-stage" style="gap:32px;flex-wrap:wrap">%s%s</div><b>Correct</b>'
               '<span>The tile, and the tile with the name beside it. Each mistake below can be compared with these.</span></div>' % (tile_html(TILE), lockup_html()))
    return ('<p style="margin:0 0 12px">The correct logo comes first. Under it are %d things that must not be done to it, each with a drawing of the mistake.</p>' % len(MISUSE)
            + correct + '<div class="l-figs l-figs4">' + ''.join(misuse_figure(k) for k in MISUSE) + '</div>'
            + '<p style="margin:0">One more rule has no drawing: the standard drawing is never used under 24 pixels. The small drawing takes its place.</p>')


# ---------------------------------------------------------------- outline and styles

CSS = '''
.l-figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:12px 0}
.l-figs4{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}
.l-figs2{grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.l-fig{margin:0;border:1px solid #d9e0ea;border-radius:8px;background:#fff;padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}
.l-fig figcaption{font-size:13px;line-height:20px;color:#667085}
.l-no figcaption b{color:#b45309}
.l-big{width:100%;height:auto;max-width:360px;align-self:center}
.l-wide{width:100%;height:auto;border-radius:4px}
.l-sizes{display:flex;flex-wrap:wrap;gap:16px 24px;align-items:flex-end;border:1px solid #d9e0ea;border-radius:8px;background:#fff;padding:16px;margin:12px 0}
.l-size{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;line-height:16px;color:#667085;text-align:center}
.l-size b{color:#172033;font-weight:600}
.l-h{margin:20px 0 8px;font-size:16px;line-height:24px;font-weight:600}
.l-vars{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin:12px 0}
.l-var{border:1px solid #d9e0ea;border-radius:8px;background:#fff;padding:12px;display:flex;flex-direction:column;gap:6px;min-width:0}
.l-var>span{color:#667085;font-size:13px;line-height:20px}
.l-stage{border:1px solid #d9e0ea;border-radius:6px;min-height:104px;display:flex;align-items:center;justify-content:center;padding:12px}
.l-cons{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
.l-meas{margin:0;padding-left:18px;color:#475467;font-size:13px;line-height:20px}
@media (max-width:760px){#steps table{min-width:0}#steps td,#steps th{padding-left:8px;padding-right:8px}}
.l-ok{border-color:rgba(21,128,61,.5)}
.l-ok>b{color:#15803d}
.l-bad{border-color:rgba(180,83,9,.5)}
.l-bad>b{color:#b45309}
.l-files{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin:12px 0}
.l-file{border:1px solid #d9e0ea;border-radius:8px;background:#fff;padding:12px;display:flex;flex-direction:column;gap:6px;min-width:0}
.l-file code{font-size:12px;line-height:16px;color:#475467;overflow-wrap:anywhere}
.l-file dl{margin:0;display:grid;gap:2px}
.l-file dl div{display:grid;grid-template-columns:88px minmax(0,1fr);gap:8px}
.l-file dt{font-size:12px;line-height:20px;text-transform:uppercase;color:#667085;font-weight:600}
.l-file dd{margin:0}
.l-file p{margin:0;color:#475467}
.l-out{margin:0;padding:0;list-style:none;border:1px solid #d9e0ea;border-radius:8px;background:#fff}
.l-out li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;padding:10px 16px;border-top:1px solid #d9e0ea}
.l-out li:first-child{border-top:0}
.l-out a{font-weight:600}
.l-out span{grid-column:1;color:#475467}
.l-out em{grid-column:2;grid-row:1;font-style:normal;font-weight:600;font-size:13px}
@media (max-width:640px){.l-out li{grid-template-columns:1fr}.l-out em{grid-column:1;grid-row:auto}}
'''

_BASE = [
    ('construction', 'Construction and clear space', 'How the mark is drawn, how it sits in its tile, how much room it needs and how small it may go.', '5 rules'),
    ('variants', 'Variants', 'The tile alone and with the name beside it, on light and on dark, and in one color.', '6 versions'),
    ('files', 'Sizes and files', 'Each file that is exported: its pixel size, its file type, its background and where it is used.', '%d files' % len(FILES)),
    ('icons', 'App icons', 'The browser tab icon, the home screen icons for phones, and the safe area each one keeps.', '3 kinds of icon'),
    ('placement', 'Placement on screens', 'Where the logo sits on a phone, a tablet and a desktop, with the margins and padding around it.', '3 screen layouts'),
    ('contrast', 'Contrast', 'The measured contrast of each variant against its background.', '%d pictures, %d pairings measured' % (len(CONTRAST), CONTRAST_COUNT)),
    ('misuse', 'Misuse', 'What must not be done to the logo, shown with examples.', '%d examples, with the correct logo first' % len(MISUSE)),
]


def _state(anchor):
    if anchor == 'construction':
        return 'Decided'
    return 'Approved' if anchor in APPROVED else 'Drafted'


SECTIONS = [(a, title, what, _state(a), 'd-yes' if _state(a) != 'Drafted' else 'd-no') for a, title, what, _ in _BASE]
NOTES = ['%s. %s' % (_state(a), note) for a, _, _, note in _BASE]
SETTLED = 1 + len(APPROVED)
WAITING = len(_BASE) - SETTLED
_NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']
OUTLINE_NOTE = '7 sections: %d settled, %d drafted' % (SETTLED, WAITING)
OUTCOME = 'A guideline for drawing, sizing and placing the logo. %s of seven sections settled' % _NUM[SETTLED].capitalize()
HUB_WAITING = ('the <a href="brand/logo-usage.html">logo usage</a> guideline has %s drafted section%s to approve'
               % (_NUM[WAITING], '' if WAITING == 1 else 's'))
if WAITING == 0:
    HUB_WAITING = 'the <a href="brand/logo-usage.html#steps">logo usage</a> guideline has every section agreed, and waits for approval as a whole'


def outline():
    items = ''.join('<li><a href="#%s">%d. %s</a><em class="%s">%s</em><span>%s</span></li>' % (a, i + 1, title, cls, state, what)
                    for i, (a, title, what, state, cls) in enumerate(SECTIONS))
    lead = 'Seven sections. %s settled, and %s wait%s for approval.' % (
        _NUM[SETTLED].capitalize() + (' is' if SETTLED == 1 else ' are'), _NUM[WAITING], 's' if WAITING == 1 else '')
    if WAITING == 0:
        lead = 'Seven sections, all settled.'
    return '<p style="margin:0 0 8px">%s</p><ol class="l-out">%s</ol>' % (lead, items)


def options():
    return ('<p style="margin:0 0 8px">Six questions were asked while the guideline was written. Each is shown with its options, the one chosen and the reason. The sections of the guideline show the results.</p>'
            '<div class="d-grid">%s</div>' % ''.join(OPTIONS[k] for k in sorted(OPTIONS)))


BUILDERS = [section_one, section_two, section_three, section_four, section_five, section_six, section_seven]
