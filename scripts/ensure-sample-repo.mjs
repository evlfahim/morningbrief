// Creates the sample git repo (sample/repo) if it doesn't exist yet.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const repo = join(root, 'sample', 'repo');
const remote = join(root, 'sample', 'repo-remote.git');
if (existsSync(join(repo, '.git'))) process.exit(0);

// Stale remote from a previous partial run: recreate it too.
import { rmSync } from 'node:fs';
if (existsSync(remote)) rmSync(remote, { recursive: true, force: true });

const FIXED_DATE = '2025-01-05T10:00:00Z';
const git = (args, cwd = repo) => execFileSync('git', args, {
  cwd,
  stdio: 'ignore',
  env: { ...process.env, GIT_AUTHOR_DATE: FIXED_DATE, GIT_COMMITTER_DATE: FIXED_DATE },
});

mkdirSync(repo, { recursive: true });
git(['init', '-q']);
git(['config', 'user.email', 'demo@example.com']);
git(['config', 'user.name', 'Demo']);
writeFileSync(join(repo, 'README.md'), '# sample repo\n');
git(['add', '.']);
git(['commit', '-qm', 'Initial commit']);
writeFileSync(join(repo, 'README.md'), '# sample repo\nmore\n');
git(['add', '.']);
git(['commit', '-qm', 'Add notes']);
git(['checkout', '-qb', 'feature/demo']);
writeFileSync(join(repo, 'feature.txt'), 'x\n');
git(['add', '.']);
git(['commit', '-qm', 'Add feature file']);
git(['checkout', '-q', 'main']);
mkdirSync(join(repo, '.morningbrief'), { recursive: true });
writeFileSync(join(repo, '.morningbrief', 'prs.json'), JSON.stringify([
  { number: 42, title: 'Add plan generation', branch: 'feature/demo', state: 'open', updatedAt: '2025-01-05T10:00:00' },
  { number: 41, title: 'Fix calendar parser', branch: 'fix/calendar', state: 'merged', updatedAt: '2025-01-04T09:00:00' },
], null, 2));
git(['add', '.morningbrief/prs.json']);
git(['commit', '-qm', 'Add sample PRs']);
git(['init', '--bare', '-q', remote]);
git(['remote', 'add', 'origin', remote]);
git(['push', '-q', 'origin', 'main']);
git(['push', '-q', 'origin', 'feature/demo']);
git(['branch', '--set-upstream-to=origin/feature/demo', 'feature/demo']);
git(['checkout', '-q', 'feature/demo']);
writeFileSync(join(repo, 'feature.txt'), 'x\nunpushed\n');
git(['add', '.']);
git(['commit', '-qm', 'Unpushed feature work']);
git(['checkout', '-q', 'main']);
console.log('sample/repo created');
