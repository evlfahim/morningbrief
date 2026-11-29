# Sample data

Deterministic sample data for a demo run (`npm run demo -- --date 2025-01-06 --repo sample/repo`).

- `calendar/events.json` — JSON calendar events (standup, deep work, design review; two overlap)
- `calendar/sample.ics` — ICS calendar with a 1:1
- `notes/overdue.md` — markdown notes with checkboxes and `(due YYYY-MM-DD)` markers
- `focus/log.json` — focus log entries (one unfinished)
- `repo/` — a real git repo (created by `scripts/ensure-sample-repo.mjs` on first `npm run demo`) with a bare `repo-remote.git` sibling so the branch is ahead of origin with commits, a `feature/demo` branch and `.morningbrief/prs.json` (one open PR)

All dates are 2025-01-05/06; pass `--date 2025-01-06` to the CLI to match.
