# Builds the table design blocks for the Database record.
BOXES = [
    ('people', 20, 20, ['id', 'Google account id', 'email', 'name', 'last signed in']),
    ('household_members', 360, 20, ['household', 'person', 'joined at']),
    ('households', 700, 20, ['id', 'name, set by the first person', 'currency', 'created at']),
    ('invitations', 20, 200, ['email', 'household', 'invited by', 'accepted at']),
    ('savings', 360, 200, ['id', 'household', 'name', 'closed at']),
    ('goals', 700, 200, ['id', 'household', 'name', 'target amount', 'target date']),
    ('change_log', 20, 380, ['household', 'person', 'when', 'what changed', 'before and after']),
    ('saving_balances', 360, 380, ['saving', 'household', 'amount', 'date it was true', 'entered by, and when']),
    ('goal_savings', 700, 380, ['goal', 'saving', 'household']),
]
W, H = 240, 150
LINES = [  # each is a list of points; the dot is drawn at the last point, the many side
    [(260, 80), (360, 80)],
    [(700, 80), (600, 80)],
    [(820, 170), (820, 200)],
    [(760, 170), (760, 190), (480, 190), (480, 200)],
    [(720, 170), (720, 180), (140, 180), (140, 200)],
    [(480, 350), (480, 380)],
    [(820, 350), (820, 380)],
    [(600, 275), (650, 275), (650, 455), (700, 455)],
]


def diagram():
    out = ['<div style="overflow-x:auto"><svg viewBox="0 0 960 550" role="img" aria-label="Nine tables and how they connect. The table below lists the same tables in words." style="min-width:720px;width:100%;height:auto;font-family:Inter,system-ui,sans-serif">']
    for pts in LINES:
        out.append('<polyline points="%s" fill="none" stroke="#667085" stroke-width="1.5"/>' % ' '.join('%d,%d' % p for p in pts))
        out.append('<circle cx="%d" cy="%d" r="4" fill="#667085"/>' % pts[-1])
    for name, x, y, cols in BOXES:
        out.append('<rect x="%d" y="%d" width="%d" height="%d" rx="8" fill="#ffffff" stroke="#d9e0ea"/>' % (x, y, W, H))
        out.append('<path d="M%d %d h%d a8 8 0 0 1 8 8 v20 h-%d v-20 a8 8 0 0 1 8 -8 z" fill="#24324a"/>' % (x + 8, y, W - 16, W))
        out.append('<text x="%d" y="%d" font-size="13" font-weight="600" fill="#ffffff">%s</text>' % (x + 12, y + 19, name))
        for i, c in enumerate(cols):
            out.append('<text x="%d" y="%d" font-size="12" fill="#172033">%s</text>' % (x + 12, y + 48 + i * 20, c))
    out.append('<text x="20" y="545" font-size="11" fill="#475467">A line runs from one row to the many rows that belong to it; the dot marks the many side. The change_log lines are left out to keep the picture clear.</text>')
    out.append('</svg></div>')
    return ''.join(out)


TABLES = [
    ('people', 'One row for each person who has signed in.', 'Their Google account identifier, email address and name, and when they last signed in. No password.'),
    ('households', 'One row for each household.', 'Its name, which is empty until the first person sets it, and its currency.'),
    ('household_members', 'Which people belong to which household.', 'One row for each person in each household, with the date they joined.'),
    ('invitations', 'The invitation list.', 'An email address, the household it is for, who invited it, and when it was accepted.'),
    ('savings', 'One row for each saving.', 'Its household and its name. A closed saving is kept and marked closed, not removed.'),
    ('saving_balances', 'Every amount a saving has ever had.', 'The amount, the date it was true, and who entered it and when. A new amount adds a row and never replaces one.'),
    ('goals', 'One row for each goal.', 'Its household, name, target amount and target date.'),
    ('goal_savings', 'Which savings count toward which goal.', 'One row for each saving counted toward a goal. A saving appears once at most.'),
    ('change_log', 'Who changed what, and when.', 'The household, the person, the time, what was changed, and the values before and after.'),
]


def tables_html():
    rows = ''.join('<tr><td><b>%s</b></td><td>%s</td><td>%s</td></tr>' % t for t in TABLES)
    return ('<div class="d-tablebox"><table><thead><tr><th>Table</th><th>What it is</th><th>What it holds</th></tr></thead><tbody>%s</tbody></table></div>' % rows)


def ul(items):
    return '<ul style="margin:0;padding-left:18px">' + ''.join('<li>%s</li>' % i for i in items) + '</ul>'


RULES = ul([
    'Every table that belongs to a household carries that household on each row. That includes the balances and the link between goals and savings.',
    'The database itself refuses any row whose household the signed-in person does not belong to. This is a rule on each table, checked on every read and every change.',
    'The app connects with an account that cannot switch those rules off.',
    'One limit: the people table is not under those rules. Sign-in must find a person by address, so the app\'s account can read names and addresses. No screen lists them.',
    'The invitation list and the record of refused sign-ins are open to the administrator only.',
    'The administrator manages invitations and sees no household\'s savings or goals but their own. Whoever runs the database can still reach it directly, and the privacy notice says so.',
    'A saving counts toward one goal at most. The database refuses a second link, so the same money is never counted twice.',
    'Amounts are stored as exact decimal numbers, never as floating-point values, so sums come out exact.',
])
KEPT = ul([
    'A balance is never overwritten. Each update adds a row, so the history of a saving is the list of its balances.',
    'The current amount of a saving is its latest balance by the date it was true.',
    'Renaming or closing a saving, and changing or closing a goal, each add a row to the change record with the values before and after.',
    'Total saved and progress toward a goal are calculated when shown. Neither is stored.',
])
BACKUP = ul([
    'A full copy of the database is taken every night and encrypted.',
    'Copies are kept outside the repository and outside the database provider.',
    'Copies are kept for 30 days, then removed.',
    'A restore from a copy is tested once each sprint.',
])
QUESTIONS = ('<div class="d-grid">'
    '<div class="d-q"><h3><span class="d-num">Q9</span>Can one saving count toward more than one goal? <span class="d-badge d-done">Decided: a</span></h3><ul><li><b>a.</b> No. A saving counts toward one goal at most.</li><li><b>b.</b> Yes, with a share of it given to each goal.</li></ul><p><b>Suggested:</b> a. If one saving counted in full toward two goals, the same money would be counted twice. Shares can be added later without reshaping the tables.</p></div>'
    '<div class="d-q"><h3><span class="d-num">Q10</span>Can the administrator see other households\' figures? <span class="d-badge d-done">Decided: a</span></h3><ul><li><b>a.</b> No. The administrator manages invitations and sees no household\'s savings or goals but their own.</li><li><b>b.</b> Yes, to help people who ask for support.</li></ul><p><b>Suggested:</b> a. People are trusting Fledge with their money, and the app should not show it to anyone outside the household. Whoever runs the database can still reach it directly, and the privacy notice says so.</p></div>'
    '<div class="d-q"><h3><span class="d-num">Q11</span>What happens when someone deletes their records? <span class="d-badge d-done">Decided: a</span></h3><ul><li><b>a.</b> They are removed at once. If they were the last person in a household, the household and everything in it goes too. Backup copies age out within 30 days.</li><li><b>b.</b> They are hidden for 30 days first, so a mistake can be undone, then removed.</li></ul><p><b>Suggested:</b> a, with an export offered on the same screen before deleting. A waiting period is kinder to mistakes but keeps records a person asked to have gone.</p></div>'
    '</div>')
ASSUMED = ul([
    '<b>One currency for each household</b>, set to US dollars for now. No currency choice is shown in the first version.',
    '<b>The sign-in library adds its own tables</b> for sessions, linked accounts and short-lived values. They are listed in the sign-in specification.',
])

DELETE = ul([
    'A person can export their household\'s records as a file at any time.',
    'Deleting removes the records at once. The export is offered on the same screen first.',
    'If the person was the last one in a household, the household and everything in it is removed too.',
    'Backup copies that still hold the records age out within 30 days.',
])
