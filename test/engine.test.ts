import { describe, it, expect } from 'vitest';
import { buildBriefing, findConflicts } from '../src/engine.js';
import type { CalendarEvent } from '../src/calendar.js';
import type { GitRepoSummary } from '../src/git.js';
import type { NoteItem } from '../src/notes.js';
import type { FocusEntry } from '../src/focus.js';

const today = new Date(2026, 10, 30); // 2026-11-30 local

function ev(title: string, startH: number, endH: number): CalendarEvent {
  return {
    title,
    start: new Date(2026, 10, 30, startH, 0),
    end: new Date(2026, 10, 30, endH, 0),
    source: 'json',
  };
}

describe('findConflicts', () => {
  it('detects overlapping events', () => {
    const conflicts = findConflicts([ev('A', 9, 11), ev('B', 10, 12), ev('C', 14, 15)]);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].events.map((e) => e.title)).toEqual(['A', 'B']);
  });
  it('returns empty for non-overlapping', () => {
    expect(findConflicts([ev('A', 9, 10), ev('B', 11, 12)])).toHaveLength(0);
  });
});

describe('buildBriefing', () => {
  it('merges sources and scores items', () => {
    const notes: NoteItem[] = [
      { text: 'Old task', done: false, due: new Date(2026, 10, 25), file: 'a.md', line: 1 },
      { text: 'Done task', done: true, due: new Date(2026, 10, 20), file: 'a.md', line: 2 },
    ];
    const focus: FocusEntry[] = [
      { date: '2026-11-30', task: 'Deep work', minutes: 30, planned: 90, done: false },
    ];
    const gitRepos: GitRepoSummary[] = [{
      path: '/repo',
      commits: [],
      branches: [{ name: 'feature', current: true, ahead: 3 }],
      prs: [{ number: 7, title: 'Add feature', state: 'open', updatedAt: new Date(2026, 10, 20) }],
    }];
    const briefing = buildBriefing({
      date: today,
      calendar: [ev('Standup', 9, 10), ev('Review', 9.5, 10.5)],
      gitRepos,
      notes,
      focus,
    });
    expect(briefing.date).toBe('2026-11-30');
    expect(briefing.overdueNotes).toHaveLength(1);
    expect(briefing.openPRs).toHaveLength(1);
    expect(briefing.unfinishedFocus).toHaveLength(1);
    expect(briefing.unpushedBranches).toHaveLength(1);
    expect(briefing.conflicts.length).toBeGreaterThan(0);
    // sorted by score desc
    for (let i = 1; i < briefing.items.length; i++) {
      expect(briefing.items[i - 1].score).toBeGreaterThanOrEqual(briefing.items[i].score);
    }
    expect(briefing.items[0].kind).toBe('note');
  });

  it('handles empty input', () => {
    const b = buildBriefing({ date: today, calendar: [], gitRepos: [], notes: [], focus: [] });
    expect(b.items).toHaveLength(0);
    expect(b.conflicts).toHaveLength(0);
  });
});
