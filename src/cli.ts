#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { loadCalendarDir } from './calendar.js';
import { loadNotesDir } from './notes.js';
import { loadFocusDir } from './focus.js';
import { loadGitRepo } from './git.js';
import { buildBriefing } from './engine.js';
import { generatePlan } from './plan.js';
import { renderHtml } from './html.js';
import { renderMarkdown } from './markdown.js';

interface CliOptions {
  dataDir: string;
  outDir: string;
  date?: Date;
  repos: string[];
  help: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = { dataDir: 'sample', outDir: 'briefing', repos: [], help: false };
  const takeValue = (flag: string, i: number): string => {
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('--')) throw new Error(`missing value for ${flag}`);
    return v;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--data' || a === '-d') { opts.dataDir = takeValue('--data', i); i++; }
    else if (a === '--out' || a === '-o') { opts.outDir = takeValue('--out', i); i++; }
    else if (a === '--date') {
      const v = takeValue('--date', i); i++;
      const d = new Date(v + 'T00:00:00');
      if (isNaN(d.getTime())) throw new Error('Invalid --date (expected YYYY-MM-DD)');
      opts.date = d;
    } else if (a === '--repo') { opts.repos.push(takeValue('--repo', i)); i++; }
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

const HELP = `morningbrief — offline daily briefing

Usage:
  morningbrief generate [--data <dir>] [--out <dir>] [--date YYYY-MM-DD] [--repo <path>]...

Options:
  --data <dir>   Data directory with calendar/, notes/, focus/ subfolders (default: sample)
  --out <dir>    Output directory for briefing.html and briefing.md (default: briefing)
  --date <date>  Reference date (default: today)
  --repo <path>  Git repo to include (repeatable)
  -h, --help     Show this help
`;

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (cmd === '--help' || cmd === '-h' || cmd === 'help' || !cmd) {
    process.stdout.write(HELP);
    process.exit(cmd ? 0 : 1);
  }
  if (cmd !== 'generate') {
    process.stderr.write(`Unknown command: ${cmd}\n\n${HELP}`);
    process.exit(1);
  }
  const opts = parseArgs(args.slice(1));
  if (opts.help) { process.stdout.write(HELP); return; }

  const dataDir = resolve(opts.dataDir);
  const date = opts.date ?? new Date();

  const [calendar, notes, focus] = await Promise.all([
    loadCalendarDir(join(dataDir, 'calendar')).catch(() => []),
    loadNotesDir(join(dataDir, 'notes')).catch(() => []),
    loadFocusDir(join(dataDir, 'focus')).catch(() => []),
  ]);
  const gitRepos = await Promise.all(opts.repos.map((r) => loadGitRepo(resolve(r))));

  const briefing = buildBriefing({ date, calendar, gitRepos, notes, focus });
  const plan = generatePlan(briefing);
  const html = renderHtml(briefing, plan);
  const md = renderMarkdown(briefing, plan);

  const outDir = resolve(opts.outDir);
  await mkdir(outDir, { recursive: true });
  const htmlPath = join(outDir, 'briefing.html');
  const mdPath = join(outDir, 'briefing.md');
  await writeFile(htmlPath, html);
  await writeFile(mdPath, md);

  console.log(`MorningBrief for ${briefing.date}`);
  console.log(`  events: ${briefing.todayEvents.length}  conflicts: ${briefing.conflicts.length}  overdue notes: ${briefing.overdueNotes.length}  open PRs: ${briefing.openPRs.length}  unfinished focus: ${briefing.unfinishedFocus.length}  unpushed branches: ${briefing.unpushedBranches.length}`);
  console.log(`  plan: ${plan.length} action${plan.length === 1 ? '' : 's'}`);
  console.log(`  wrote ${htmlPath}`);
  console.log(`  wrote ${mdPath}`);
}

main().catch((err) => {
  console.error(`morningbrief: ${err.message}`);
  process.exit(1);
});
