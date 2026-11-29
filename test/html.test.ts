import { describe, it, expect } from 'vitest';
import { buildBriefing } from '../src/engine.js';
import { generatePlan } from '../src/plan.js';
import { renderHtml } from '../src/html.js';
import type { CalendarEvent } from '../src/calendar.js';

const date = new Date(2025, 0, 6);
const events: CalendarEvent[] = [
  { title: 'Standup', start: new Date(2025, 0, 6, 9, 0), end: new Date(2025, 0, 6, 9, 30) },
  { title: 'Deep work', start: new Date(2025, 0, 6, 10, 0), end: new Date(2025, 0, 6, 12, 0) },
];

describe('renderHtml', () => {
  it('renders a single-file HTML with plan, search and theme toggle', () => {
    const briefing = buildBriefing({ date, calendar: events, gitRepos: [], notes: [], focus: [] });
    const plan = generatePlan(briefing);
    const html = renderHtml(briefing, plan);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Today\'s plan');
    expect(html).toContain('id="search"');
    expect(html).toContain('id="themeBtn"');
    expect(html).toContain('Standup');
    expect(html).toContain('2025-01-06');
  });

  it('escapes HTML in titles', () => {
    const briefing = buildBriefing({ date, calendar: [{ title: '<b>x</b>', start: new Date(2025, 0, 6, 9), end: new Date(2025, 0, 6, 10) }], gitRepos: [], notes: [], focus: [] });
    const html = renderHtml(briefing, []);
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).not.toContain('<b>x</b>');
  });
});

describe('renderHtml details', () => {
  it('renders empty plan and empty schedule states', () => {
    const briefing = buildBriefing({ date, calendar: [], gitRepos: [], notes: [], focus: [] });
    const html = renderHtml(briefing, []);
    expect(html).toContain('Nothing urgent');
    expect(html).toContain('No events today');
  });

  it('renders plan items with ranks, reasons and actions', () => {
    const briefing = buildBriefing({ date, calendar: events, gitRepos: [], notes: [], focus: [] });
    const plan = generatePlan(briefing);
    const html = renderHtml(briefing, plan);
    expect(html).toContain('<ol class="plan">');
    expect(html).toContain('<span class="rank">1</span>');
    expect(html).toContain('plan-reason');
    expect(html).toContain('plan-action');
  });

  it('renders severity badges and data-search attributes on items', () => {
    const briefing = buildBriefing({ date, calendar: events, gitRepos: [], notes: [], focus: [] });
    const html = renderHtml(briefing, []);
    expect(html).toContain('class="badge badge-');
    expect(html).toContain('data-search=');
  });

  it('escapes plan reason and action text', () => {
    const briefing = buildBriefing({ date, calendar: events, gitRepos: [], notes: [], focus: [] });
    const plan = [{ rank: 1, title: 'T', reason: '<script>', action: 'a & b', kind: 'note' as const, score: 1, severity: 'low' as const }];
    const html = renderHtml(briefing, plan);
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('a &amp; b');
  });

  it('includes theme toggle script and search input wiring', () => {
    const briefing = buildBriefing({ date, calendar: events, gitRepos: [], notes: [], focus: [] });
    const html = renderHtml(briefing, []);
    expect(html).toContain('localStorage');
    expect(html).toContain('prefers-color-scheme');
    expect(html).toContain('id="items"');
  });
});
