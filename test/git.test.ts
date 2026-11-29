import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { parseGitLog, parseBranches, parsePRs, loadGitRepo } from '../src/git.js';

const execFileAsync = promisify(execFile);

describe('parseGitLog', () => {
  it('parses delimited log lines', () => {
    const text = 'abc123|Alice|1730000000|feat: add thing\ndef456|Bob|1730000100|fix: bug\n';
    const commits = parseGitLog(text);
    expect(commits).toHaveLength(2);
    expect(commits[0].hash).toBe('abc123');
    expect(commits[0].author).toBe('Alice');
    expect(commits[0].subject).toBe('feat: add thing');
    expect(commits[0].timestamp.getTime()).toBe(1730000000 * 1000);
  });

  it('skips malformed lines', () => {
    expect(parseGitLog('garbage\n\n')).toHaveLength(0);
  });
});

describe('parseBranches', () => {
  it('parses branch lines with tracking info', () => {
    const text = 'main|*|origin/main|\nfeature||origin/feature|[ahead 2, behind 1]\n';
    const branches = parseBranches(text);
    expect(branches).toHaveLength(2);
    expect(branches[0].current).toBe(true);
    expect(branches[1].ahead).toBe(2);
    expect(branches[1].behind).toBe(1);
  });
});

describe('parsePRs', () => {
  it('parses array and wrapper formats', () => {
    const arr = parsePRs(JSON.stringify([{ number: 1, title: 'T', state: 'open' }]));
    expect(arr[0].number).toBe(1);
    const wrap = parsePRs(JSON.stringify({ prs: [{ number: 2, title: 'U', state: 'merged', updated_at: '2026-11-01T00:00:00Z' }] }));
    expect(wrap[0].state).toBe('merged');
    expect(wrap[0].updatedAt?.toISOString()).toBe('2026-11-01T00:00:00.000Z');
  });

  it('rejects invalid state', () => {
    expect(() => parsePRs(JSON.stringify([{ number: 1, state: 'weird' }]))).toThrow();
  });
});

describe('loadGitRepo', () => {
  let dir: string;
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'mb-git-'));
    await execFileAsync('git', ['init', '-b', 'main', dir]);
    await execFileAsync('git', ['-C', dir, 'config', 'user.email', 't@t']);
    await execFileAsync('git', ['-C', dir, 'config', 'user.name', 'Tester']);
    await writeFile(join(dir, 'a.txt'), 'hello\n');
    await execFileAsync('git', ['-C', dir, 'add', 'a.txt']);
    await execFileAsync('git', ['-C', dir, 'commit', '-m', 'initial commit']);
    await mkdir(join(dir, '.morningbrief'), { recursive: true });
    await writeFile(join(dir, '.morningbrief', 'prs.json'), JSON.stringify([{ number: 7, title: 'Add feature', state: 'open' }]));
  });
  afterAll(async () => { await rm(dir, { recursive: true, force: true }); });

  it('loads commits, branches and PRs from a real repo', async () => {
    const summary = await loadGitRepo(dir);
    expect(summary.commits.length).toBeGreaterThanOrEqual(1);
    expect(summary.commits[0].subject).toBe('initial commit');
    expect(summary.branches.some(b => b.name === 'main' && b.current)).toBe(true);
    expect(summary.prs).toHaveLength(1);
    expect(summary.prs[0].number).toBe(7);
  });
});
