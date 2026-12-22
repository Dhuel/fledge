# Design page build

The pages in [`01_Design`](../../01_Design/) are built here. They are never edited by hand.

| File | What it does |
|---|---|
| `build_site.py` | Builds every page and the hub. It reads the records in `00_Process`. |
| `db_design.py` | The table drawing and the rules on the Database record. |
| `logo_usage.py` | The Logo usage record. Every measurement is worked out from the mark's own artwork. |
| `doc_template.html` | The first single-page version of the design record. The history lists and shared styles are read from it. |
| `sources/` | The drawings of the name options and the screens, as they were first made. |

Rebuild the pages:

```
npm run build:design
```

Check that the pages match the script. This runs before every commit:

```
npm run check:built
```

The script needs Python 3 and nothing else.

One earlier drawing is left out on purpose. It showed a filled-in Home with invented figures, and was withdrawn when Fledge set the rule that no invented data is shown.
