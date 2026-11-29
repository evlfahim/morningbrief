# MorningBrief

> An offline, local-first daily briefing that merges calendar, git, notes and focus logs into one actionable page that ends in a concrete plan, not a wall of data.

Task: MorningBrief: offline daily briefing that turns calendar, git, notes and focus logs into one actionable page; better than dashboards by ending in a plan, not a wall of data. #productivity #web #obsidian _(idea from Jarvis)_

## Why it is better than what exists
- Horizon/ai-daily-briefing: news-only feeds with no personal context or action output
- wechat-intelligence-hub: strong on WeChat, but not a unified personal morning brief
- Generic dashboards: show data but never tell you what to do

## Features
- Local-first ingestion of calendar (ICS/JSON), git repos (commits, branches, PRs), Obsidian notes and focus logs (plain text/JSON)
- Single-page HTML briefing with dark/light theme, search, and a 'Today's plan' section
- Action extraction: overdue notes, open PRs, unfinished focus blocks, calendar conflicts
- Markdown + HTML dual output like ai-daily-briefing
- Deterministic local engine with sample data and tests, no paid services
- Optional Codex/agent skill entry point that regenerates the brief

## Stack
TypeScript/Node (or Python) CLI + single-file HTML renderer, no external services

## Becoming a plugin
Core logic (ingestion, scoring, plan generation) lives in a separate module from the HTML/UI layer, so it can be wrapped as an Obsidian plugin or a Codex skill later

## Steps
- [x] 1. Set up repo with package.json, TypeScript, vitest, and a sample data folder
- [x] 2. Implement calendar ingestion (ICS/JSON) with tests
- [x] 3. Implement git ingestion (log, branches, PRs) with tests
- [x] 4. Implement notes and focus-log ingestion with tests
- [x] 5. Build the briefing engine: merge sources, score items, detect conflicts and overdue actions
- [x] 6. Generate the actionable plan section (top 3-5 actions with reasons)
- [x] 7. Render single-file HTML briefing (search, theme toggle, plan section)
- [x] 8. Render Markdown output alongside HTML
- [x] 9. Add CLI entry point: `morningbrief generate`
- [x] 10. Add sample data and a demo run
- [x] 11. Add tests for plan generation and HTML rendering
- [x] 12. Write README with run instructions and plugin-wrapping notes
- [x] 13. Validate flag values in cli.ts and exit 1 with a clear 'missing value for --<flag>' message
- [ ] 14. Fix Markdown renderer to not escape punctuation (e.g. dots/hyphens/slashes) in plain text
- [ ] 15. Implement per-kind reasonFor() in plan.ts (overdue note, open PR, focus block, conflict, unpushed branch)
- [ ] 16. Make demo/default run deterministic (pin --date in npm run demo) so briefing/ output is stable
