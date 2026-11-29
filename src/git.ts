import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface GitCommit {
  hash: string;
  author: string;
  timestamp: Date;
  subject: string;
}

export interface GitBranch {
  name: string;
  current: boolean;
  upstream?: string;
  ahead?: number;
  behind?: number;
}

export interface GitPR {
  number: number;
  title: string;
  branch?: string;
  state: 'open' | 'merged' | 'closed';
  url?: string;
  updatedAt?: Date;
}

export interface GitRepoSummary {
  path: string;
  commits: GitCommit[];
  branches: GitBranch[];
  prs: GitPR[];
}

/** Parse `git log --pretty=format:%H|%an|%at|%s` output (unit-separator delimited). */
export function parseGitLog(text: string): GitCommit[] {
  const commits: GitCommit[] = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split('|');
    if (parts.length < 4) continue;
    const [hash, author, ts, ...rest] = parts;
    const subject = rest.join('|');
    const epoch = parseInt(ts, 10);
    if (!hash || isNaN(epoch)) continue;
    commits.push({ hash, author, timestamp: new Date(epoch * 1000), subject });
  }
  return commits;
}

/** Parse `git branch --no-color --format='%(refname:short)|%(HEAD)|%(upstream:short)|%(upstream:track)'` output. */
export function parseBranches(text: string): GitBranch[] {
  const branches: GitBranch[] = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split('|');
    const name = parts[0];
    if (!name) continue;
    const current = parts[1] === '*';
    const upstream = parts[2] || undefined;
    const track = parts[3] ?? '';
    const ahead = /ahead (\d+)/.exec(track);
    const behind = /behind (\d+)/.exec(track);
    branches.push({
      name,
      current,
      upstream,
      ahead: ahead ? parseInt(ahead[1], 10) : undefined,
      behind: behind ? parseInt(behind[1], 10) : undefined,
    });
  }
  return branches;
}

interface JSONPR {
  number?: number;
  title?: string;
  branch?: string;
  state?: string;
  url?: string;
  updatedAt?: string;
  updated_at?: string;
}

/** Parse a JSON file of PRs (array or {prs: [...]}). */
export function parsePRs(text: string): GitPR[] {
  const data = JSON.parse(text);
  const list: JSONPR[] = Array.isArray(data) ? data : (data.prs ?? data.items ?? []);
  return list.map((p, i) => {
    const state = (p.state ?? 'open').toLowerCase();
    if (state !== 'open' && state !== 'merged' && state !== 'closed') {
      throw new Error(`PR #${p.number ?? i} has invalid state: ${p.state}`);
    }
    const updatedRaw = p.updatedAt ?? p.updated_at;
    const updatedAt = updatedRaw ? new Date(updatedRaw) : undefined;
    if (updatedAt && isNaN(updatedAt.getTime())) throw new Error(`PR #${p.number ?? i} has invalid updatedAt`);
    return {
      number: p.number ?? i + 1,
      title: p.title ?? '(untitled)',
      branch: p.branch,
      state: state as GitPR['state'],
      url: p.url,
      updatedAt,
    };
  });
}

async function git(repoPath: string, args: string[]): Promise<string> {
  const { stdout } = await execFileAsync('git', ['-C', repoPath, ...args], { maxBuffer: 10 * 1024 * 1024 });
  return stdout;
}

/** Load git summary for a repo. PRs come from <repoPath>/.morningbrief/prs.json or a provided prsPath. */
export async function loadGitRepo(repoPath: string, prsPath?: string): Promise<GitRepoSummary> {
  const [logOut, branchOut] = await Promise.all([
    git(repoPath, ['log', '-n', '20', '--pretty=format:%H|%an|%at|%s']).catch(() => ''),
    git(repoPath, ['branch', '--no-color', '--format=%(refname:short)|%(HEAD)|%(upstream:short)|%(upstream:track)']).catch(() => ''),
  ]);
  const commits = parseGitLog(logOut);
  const branches = parseBranches(branchOut);

  let prs: GitPR[] = [];
  const prsFile = prsPath ?? join(repoPath, '.morningbrief', 'prs.json');
  try {
    prs = parsePRs(await readFile(prsFile, 'utf8'));
  } catch {
    prs = [];
  }
  return { path: repoPath, commits, branches, prs };
}
