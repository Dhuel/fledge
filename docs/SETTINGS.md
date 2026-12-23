# Settings

Every setting a running copy of Fledge needs is listed here, and nowhere else.

## Needed to run the app

Sign-in needs the first five. The app stops and names the first one that is missing.

The daily job needs the sixth. Without it the app still runs, and the job refuses every request.

| Setting | What it is for |
|---|---|
| `DATABASE_URL` | The connection to the Postgres database, for the app's own database account |
| `GOOGLE_CLIENT_ID` | Identifies Fledge to Google for sign-in |
| `GOOGLE_CLIENT_SECRET` | Proves to Google that a sign-in request comes from Fledge |
| `BETTER_AUTH_SECRET` | Signs the session cookie. A long random value that nobody else knows |
| `BETTER_AUTH_URL` | The address of the site, such as `http://localhost:3000` on your computer |
| `CRON_SECRET` | Lets the hosting provider run the daily job. A random value of at least 16 characters |

Building the app and running the tests need none of them. The tests make their own throwaway database and use a stand-in for Google.

## The address Google sends people back to

Google asks for this address when the credentials are created. It is the site's address followed by `/api/auth/callback/google`.

On your computer that is `http://localhost:3000/api/auth/callback/google`.

## The daily job

Once a day the hosting provider asks the app to remove refusal records older than 30 days. Vercel sends the value of `CRON_SECRET` with that request, and the job runs only when the value matches.

Any other request is refused, and nothing is removed.

## Two database accounts

The app and the owner's commands use different database accounts.

| Account | Used by | What it may do |
|---|---|---|
| The database owner | `npm run db:apply` and `npm run invitations` | Make the tables, and read and change the invitation list |
| The app's account | The running app, through `DATABASE_URL` | Sign people in, read only the household of the person signed in, and ask the database to name it |

The app's account belongs to the `fledge_app` role, which the first database script makes. It cannot read the invitation list, change a household row directly, or switch the household rules off.

The owner's commands also read `DATABASE_URL`. Set it to the owner's connection in the terminal that runs them, for that run only.

## Where the values go

Values never go in this repository. [`.env.example`](../.env.example) holds the names only.

To run a copy on your computer, copy `.env.example` to `.env.local` and fill in the values. Git ignores that file, and a check stops any settings file with values from being committed.

A hosted copy keeps its values with the hosting provider.
