// Stops secrets, personal details and data files from being committed.
// It reports the file, line and kind of problem, never the value it found.
// Usage: node scripts/check-files.mjs          (staged files)
//        node scripts/check-files.mjs --all    (every tracked file)
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const MAX_BYTES = 1024 * 1024;
const BANNED_NAME = /(\.(db|sqlite|sqlite3|xlsx|xls|csv|pdf|zip|7z|gz|tar|log|pem|key)$)|((^|\/)\.env(\.(?!example$)[^/]*)?$)/i;
const ALLOWED_EMAIL = /@(users\.noreply\.github\.com|anthropic\.com|example\.(com|org|net)|[a-z0-9-]+\.example)$/i;

const PATTERNS = [
  ['cloud access key', /AKIA[0-9A-Z]{16}/],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['GitHub token', /gh[pousr]_[A-Za-z0-9]{36,}/],
  ['hard-coded secret', /(api[_-]?key|secret|token|password|passwd)\s*[:=]\s*['"][^'"\s]{12,}['"]/i],
  ['personal folder path', /[A-Za-z]:\\Users\\[^\\\s]+|\/(Users|home)\/[a-z][a-z0-9._-]+\//],
];
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export function checkFile(name, content, size = Buffer.byteLength(content)) {
  const found = [];
  if (BANNED_NAME.test(name)) return [{ file: name, line: 0, kind: 'file type not allowed' }];
  if (size > MAX_BYTES) return [{ file: name, line: 0, kind: 'file over 1 MB' }];
  content.split(/\r?\n/).forEach((text, i) => {
    for (const [kind, re] of PATTERNS) if (re.test(text)) found.push({ file: name, line: i + 1, kind });
    for (const address of text.match(EMAIL) ?? []) {
      if (!ALLOWED_EMAIL.test(address)) found.push({ file: name, line: i + 1, kind: 'email address' });
    }
  });
  return found;
}

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter(Boolean);
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const all = process.argv.includes('--all');
  const files = all ? git(['ls-files']) : git(['diff', '--cached', '--name-only', '--diff-filter=ACM']);
  const found = files.flatMap((f) => {
    const size = statSync(f).size;
    const isBinary = /\.(png|jpg|jpeg|gif|webp|ico|woff2?)$/i.test(f);
    return checkFile(f, isBinary || size > MAX_BYTES ? '' : readFileSync(f, 'utf8'), size);
  });
  if (found.length) {
    for (const p of found) console.error(`${p.file}${p.line ? ':' + p.line : ''}: ${p.kind}`);
    console.error(`\nFile check failed: ${found.length} problem(s). Values are never printed.`);
    process.exit(1);
  }
  console.log(`File check passed: ${files.length} file(s).`);
}
