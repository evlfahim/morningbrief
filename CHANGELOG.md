# Changelog

## 0.1.0

Initial release.

- Local-first ingestion of calendar (ICS/JSON), git repos (commits, branches, PRs), Obsidian-style notes and focus logs (plain text/JSON)
- Single-page HTML briefing with dark/light theme toggle, live search and a "Today's plan" section
- Action extraction: overdue notes, open PRs, unfinished focus blocks, calendar conflicts, unpushed branches
- Markdown + HTML dual output
- Deterministic local engine with sample data and tests (vitest)
- CLI entry point: `morningbrief generate`
- Plugin-friendly core (ingestion, scoring, plan generation separated from the HTML/UI layer)
