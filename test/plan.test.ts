import { describe, it, expect } from 'vitest';
import { buildBriefing } from '../src/engine.js';
import { generatePlan } from '../src/plan.js';
import type { CalendarEvent } from '../src/calendar.js';
import type { NoteItem } from '../src/notes.js';
import type { FocusEntry } from '../src/focus.js';

const today = new Date(2026, 10, 30, 9, 0, 0);

describe('generatePlan', () => {
  it('returns 3-5 ranked actions with reasons', () => {
    const notes: NoteItem[] = [
      { text: 'Finish report', done: false, due: new Date(2026, 10, 25), file: 'a.md', line: 1 },
      { text: 'Review PR notes', done: false, due: new Date(2026, 10, 28), file: 'b.md', line: 2 },
    ];
    const focus: FocusEntry[] = [
      { date: '2026-11-30', task: 'Deep work', minutes: 30, planned: 90 },
    ];
    const briefing = buildBriefing({ date: today, calendar: [], gitRepos: [], notes, focus });
    const plan = generatePlan(briefing);
    expect(plan.length).toBeGreaterThanOrEqual(3);
    expect(plan.length).toBeLessThanOrEqual(5);
    expect(plan[0].rank).toBe(1);
    expect(plan[0].reason.length).toBeGreaterThan(0);
    expect(plan[0].action.length).toBeGreaterThan(0);
  });

  it('falls back to items when no actionable items exist', () => {
    const ev: CalendarEvent = { title: 'Standup', start: new Date(2026, 10, 30, 10), end: new Date(2026, 10, 30, 10, 30) };
    const briefing = buildBriefing({ date: today, calendar: [ev], gitRepos: [], notes: [], focus: [] });
    const plan = generatePlan(briefing);
    expect(plan.length).toBeGreaterThanOrEqual(1);
  });
});
