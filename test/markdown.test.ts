import { describe, it, expect } from 'vitest';
import { buildBriefing } from '../src/engine.js';
import { generatePlan } from '../src/plan.js';
import { renderMarkdown } from '../src/markdown.js';
import type { CalendarEvent } from '../src/calendar.js';

const date = new Date(2025, 0, 6);
const events: CalendarEvent[] = [
  { title: 'Standup', start: new Date(2025, 0, 6, 9, 0), end: new Date(2025, 0, 6, 9, 30) },
];

describe('renderMarkdown', () => {
  it('renders plan, schedule and summary sections', () => {
    const briefing = buildBriefing({ date, calendar: events, gitRepos: [], notes: [], focus: [] });
    const plan = generatePlan(briefing);
    const md = renderMarkdown(briefing, plan);
    expect(md).toContain('# MorningBrief — 2025-01-06');
    expect(md).toContain("## Today's plan");
    expect(md).toContain("## Today's schedule");
    expect(md).toContain('Standup');
    expect(md).toContain('## Summary');
    expect(md).toContain('Today\'s events: 1');
  });

  it('handles empty briefing gracefully', () => {
    const briefing = buildBriefing({ date, calendar: [], gitRepos: [], notes: [], focus: [] });
    const md = renderMarkdown(briefing, []);
    expect(md).toContain('Nothing urgent');
    expect(md).toContain('No events today');
    expect(md).toContain('No items');
  });
});

describe('mdEscape punctuation', () => {
  it('does not escape dots, hyphens, slashes or plus signs in plain text', () => {
    const briefing = buildBriefing({ date, calendar: events, gitRepos: [], notes: [], focus: [] });
    const md = renderMarkdown(briefing, []);
    expect(md).toContain('2025-01-06');
    expect(md).not.toContain('2025\\-01\\-06');
  });
});
