# Security

Fledge is at the design stage and holds no personal data. Security is still treated as part of every feature from the start.

## Reporting a problem

Please do not post the details of a security problem in a public issue. Use [Report a vulnerability](https://github.com/Dhuel/fledge/security/advisories/new) instead. The report goes privately to the owner.

## How the project protects data

- No personal or financial records are stored in this repository. Fledge shows no invented data either: records exist only in the database.
- Every commit is checked for secrets, personal details and data files before it is accepted.
- Every push is scanned again on GitHub, including the full history.
- Each feature defines who may see and change its data before it is built.
