# Settings

Every setting a running copy of Fledge needs is listed here, and nowhere else.

## Needed today

None. The app needs no settings to run. It has one page, with no sign-in and no database.

## To come

| Setting | What it is for | Needed when |
|---|---|---|
| `DATABASE_URL` | The connection to the Postgres database | The first feature that stores data is built |
| `GOOGLE_CLIENT_ID` | Identifies Fledge to Google for sign-in | Sign-in is built |
| `GOOGLE_CLIENT_SECRET` | Proves to Google that a sign-in request comes from Fledge | Sign-in is built |

These names are not final. They are settled when the sign-in library is chosen, and that library may need more settings.

## Where the values go

Values never go in this repository. [`.env.example`](../.env.example) holds the names only.

To run a copy on your computer once a setting is needed, copy `.env.example` to `.env.local` and fill in the values. Git ignores that file, and a check stops any settings file with values from being committed.

A hosted copy keeps its values with the hosting provider.
