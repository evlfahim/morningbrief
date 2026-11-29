# MorningBrief

An offline, local-first daily briefing that merges calendar, git, notes and focus logs into one actionable page — ending in a concrete plan, not a wall of data.

![Desktop screenshot](docs/screenshots/desktop.png)

![Mobile screenshot](docs/screenshots/mobile.png)

## Why it's better

| | MorningBrief | Horizon / ai-daily-briefing | wechat-intelligence-hub | Generic dashboards |
|---|---|---|---|---|
| Personal context (calendar, git, notes, focus) | ✅ | ❌ news-only | ❌ WeChat-focused | Partial |
| Ends in a concrete plan (top 3–5 actions with reasons) | ✅ | ❌ | ❌ | ❌ |
| Local-first, no external services | ✅ | ❌ | ❌ | Varies |
| Deterministic, testable engine | ✅ | ❌ | ❌ | Varies |

## Features

- **Local-first ingestion** of calendar (ICS/JSON), git repos (commits, branches, PRs), Obsidian-style notes and focus logs (plain text/JSON)
- **Single-page HTML briefing** with dark/light theme toggle, live search and a "Today's plan" section
- **Action extraction**: overdue notes, open PRs, unfinished focus blocks, calendar conflicts, unpushed branches
- **Markdown + HTML dual output**
- **Deterministic local engine** with sample data and tests — no paid services
- **Plugin-friendly core**: ingestion, scoring and plan generation live in a separate module from the HTML/UI layer

## Install

```sh
npm install
npm run build
```

Requires Node.js 18+ and git.

## Run

```sh
# Demo run against the bundled sample data
npm run demo

# Or run the CLI directly
node dist/cli.js generate --data sample --date 2025-01-06 --repo sample/repo --out briefing
```

This writes `briefing/briefing.html` and `briefing/briefing.md`.

### CLI

```
morningbrief generate [--data <dir>] [--out <dir>] [--date YYYY-MM-DD] [--repo <path>]...
```

- `--data <dir>` — data directory with `calendar/`, `notes/`, `focus/` subfolders (default: `sample`)
- `--out <dir>` — output directory for `briefing.html` and `briefing.md` (default: `briefing`)
- `--date <date>` — reference date (default: today)
- `--repo <path>` — git repo to include (repeatable)
- `-h, --help` — show help

After `npm install`, the `morningbrief` binary is available via the `bin` entry (`dist/cli.js`).

## Data layout

```
<data>/
  calendar/   *.json (events) and *.ics (iCalendar)
  notes/      *.md notes with checkboxes and (due YYYY-MM-DD) markers
  focus/      *.json focus log entries
```

Git repos are passed via `--repo`. Each repo may contain `.morningbrief/prs.json` for open PRs (see `sample/repo/.morningbrief/prs.json`).

## Tests

```sh
npm test          # vitest suite
npm run typecheck # tsc --noEmit
```

## Architecture

Core logic is separated from the UI layer so it can be wrapped as an Obsidian plugin or a Codex skill:

- `src/calendar.ts`, `src/git.ts`, `src/notes.ts`, `src/focus.ts` — ingestion (pure parsers + dir loaders)
- `src/engine.ts` — merges sources, scores items, detects conflicts and overdue actions (`buildBriefing`)
- `src/plan.ts` — `generatePlan()` picks the top 3–5 actions with reasons
- `src/html.ts`, `src/markdown.ts` — renderers (UI layer)
- `src/cli.ts` — CLI entry point
- `src/index.ts` — public exports

## Plugin wrapping

- **Obsidian plugin**: import `buildBriefing`, `generatePlan`, `renderHtml`/`renderMarkdown` from `src/index.ts` (or the built `dist/index.js`). Point the plugin at the vault's `calendar/`, `notes/`, `focus/` folders and call the same loaders; render the HTML into a sidebar/modal view. No network access needed.
- **Codex/agent skill**: expose `morningbrief generate --data <dir> --repo <path>` as a shell command, or import the core functions in a small wrapper script. The engine is deterministic and side-effect free, so it is safe to run from an agent.

## License

MIT
