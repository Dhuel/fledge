// Stops a commit from leaving this computer with a personal email address as its author.
// Fledge is public, and every commit is made with a private GitHub address, which ends in users.noreply.github.com.
// A fresh copy of the repository takes the computer's own git setting instead, so the check reads both:
//   the address git would put on the next commit, and
//   the author and the committer of every commit that is not yet on GitHub.
// It reports the commit and which field, never the address.
//
//   node scripts/check-authors.mjs
//
// To set the address for this repository only:
//   git config user.email "<your private GitHub address>"
import { execFileSync } from 'node:child_process';

const PRIVATE = /@users\.noreply\.github\.com$|^noreply@github\.com$/i;

// What is wrong, as sentences. `commitsHere` is false where nothing is committed, such as the checks GitHub runs.
export function authorProblems({ setting, commits, commitsHere = true }) {
  const problems = [];
  if (commitsHere && !PRIVATE.test(setting ?? '')) {
    problems.push(setting
      ? 'The address in git config user.email is not a private GitHub address. Set one for this repository before the next commit.'
      : 'No address is set in git config user.email. Set a private GitHub address for this repository.');
  }
  for (const { id, author, committer } of commits) {
    if (!PRIVATE.test(author)) problems.push(`Commit ${id}: the author address is not a private GitHub address.`);
    if (!PRIVATE.test(committer)) problems.push(`Commit ${id}: the committer address is not a private GitHub address.`);
  }
  return problems;
}

function git(args) {
  try { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  // Where GitHub runs the checks, nothing is committed, and there is nothing unpublished to read.
  const commitsHere = !process.env.CI;
  const upstream = git(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}']);
  const log = commitsHere && upstream ? git(['log', `${upstream}..HEAD`, '--format=%h %ae %ce']) : '';
  const commits = (log ?? '').split('\n').filter(Boolean).map((line) => { const [id, author, committer] = line.split(' '); return { id, author, committer }; });
  const problems = authorProblems({ setting: git(['config', 'user.email']) ?? '', commits, commitsHere });
  if (problems.length) {
    for (const line of problems) console.error(line);
    console.error(`\nAuthor check failed: ${problems.length} problem(s). Addresses are never printed.`);
    process.exit(1);
  }
  console.log(`Author check passed: ${commits.length} commit(s) not yet on GitHub.`);
}
