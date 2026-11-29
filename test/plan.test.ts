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

describe('generatePlan edge cases', () => {
  it('returns empty plan for an empty briefing', () => {
    const briefing = buildBriefing({ date: today, calendar: [], gitRepos: [], notes: [], focus: [] });
    expect(generatePlan(briefing)).toEqual([]);
  });

  it('respects maxItems and never exceeds 5', () => {
    const notes = Array.from({ length: 8 }, (_, i) => ({
      text: `Note ${i}`, done: false, due: new Date(2026, 10, 20 + i), file: 'f.md', line: i + 1,
    }));
    const briefing = buildBriefing({ date: today, calendar: [], gitRepos: [], notes, focus: [] });
    expect(generatePlan(briefing, 3).length).toBeLessThanOrEqual(3);
    expect(generatePlan(briefing, 99).length).toBeLessThanOrEqual(5);
  });

  it('ranks actions in descending score order with sequential ranks', () => {
    const notes = [
      { text: 'Old note', done: false, due: new Date(2026, 10, 1), file: 'a.md', line: 1 },
      { text: 'Recent note', done: false, due: new Date(2026, 10, 28), file: 'b.md', line: 2 },
    ];
    const briefing = buildBriefing({ date: today, calendar: [], gitRepos: [], notes, focus: [] });
    const plan = generatePlan(briefing);
    for (let i = 0; i < plan.length; i++) {
      expect(plan[i].rank).toBe(i + 1);
      if (i > 0) expect(plan[i - 1].score).toBeGreaterThanOrEqual(plan[i].score);
    }
  });

  it('drops plain calendar reminders when actionable items exist', () => {
    const ev: CalendarEvent = { title: 'Standup', start: new Date(2026, 10, 30, 10), end: new Date(2026, 10, 30, 10, 30) };
    const notes: NoteItem[] = [
      { text: 'Overdue', done: false, due: new Date(2026, 10, 20), file: 'a.md', line: 1 },
    ];
    const briefing = buildBriefing({ date: today, calendar: [ev], gitRepos: [], notes, focus: [] });
    const plan = generatePlan(briefing);
    expect(plan.every((p) => p.kind !== 'calendar')).toBe(true);
  });

  it('keeps calendar conflicts in the plan', () => {
    const ev1: CalendarEvent = { title: 'A', start: new Date(2026, 10, 30, 9), end: new Date(2026, 10, 30, 10, 30) };
    const ev2: CalendarEvent = { title: 'B', start: new Date(2026, 10, 30, 10), end: new Date(2026, 10, 30, 11) };
    const briefing = buildBriefing({ date: today, calendar: [ev1, ev2], gitRepos: [], notes: [], focus: [] });
    const plan = generatePlan(briefing);
    expect(plan.some((p) => p.title.startsWith('Calendar conflict'))).toBe(true);
  });
});

describe('reasonFor per-kind reasons', () => {
  it('produces kind-specific reasons', () => {
    const notes: NoteItem[] = [
      { text: 'Finish report', done: false, due: new Date(2026, 10, 25), file: 'a.md', line: 1 },
    ];
    const focus: FocusEntry[] = [
      { date: '2026-11-30', task: 'Deep work', minutes: 30, planned: 90 },
    ];
    const briefing = buildBriefing({ date: today, calendar: [], gitRepos: [], notes, focus });
    const plan = generatePlan(briefing);
    const note = plan.find((p) => p.kind === 'note');
    const foc = plan.find((p) => p.kind === 'focus');
    expect(note?.reason).toMatch(/^Overdue note/);
    expect(foc?.reason).toMatch(/^Focus block short of plan/);
  });
});
