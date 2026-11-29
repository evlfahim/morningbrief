import type { CalendarEvent } from './calendar.js';
import type { GitRepoSummary, GitPR } from './git.js';
import type { NoteItem } from './notes.js';
import type { FocusEntry } from './focus.js';

export interface BriefingInput {
  /** Reference "today" (local date). */
  date: Date;
  calendar: CalendarEvent[];
  gitRepos: GitRepoSummary[];
  notes: NoteItem[];
  focus: FocusEntry[];
}

export type ItemKind = 'note' | 'pr' | 'focus' | 'calendar' | 'git';

export interface ScoredItem {
  id: string;
  kind: ItemKind;
  title: string;
  detail: string;
  action: string;
  score: number;
  severity: 'high' | 'medium' | 'low';
  due?: Date;
}

export interface CalendarConflict {
  events: CalendarEvent[];
  overlapMinutes: number;
}

export interface Briefing {
  date: string; // YYYY-MM-DD
  todayEvents: CalendarEvent[];
  conflicts: CalendarConflict[];
  overdueNotes: NoteItem[];
  openPRs: (GitPR & { repo: string })[];
  unfinishedFocus: FocusEntry[];
  unpushedBranches: { repo: string; name: string; ahead: number }[];
  items: ScoredItem[];
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function daysBetween(a: Date, b: Date): number {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(ms / 86400000);
}

function severityFor(score: number): ScoredItem['severity'] {
  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
}

/** Find groups of calendar events that overlap (same-day). */
export function findConflicts(events: CalendarEvent[]): CalendarConflict[] {
  const sorted = [...events].sort((a, b) => a.start.getTime() - b.start.getTime());
  const conflicts: CalendarConflict[] = [];
  let group: CalendarEvent[] = [];
  let groupEnd: Date | null = null;
  const flush = () => {
    if (group.length >= 2) {
      const end = new Date(Math.max(...group.map((e) => e.end.getTime())));
      const start = new Date(Math.min(...group.map((e) => e.start.getTime())));
      conflicts.push({ events: group, overlapMinutes: Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000)) });
    }
    group = [];
    groupEnd = null;
  };
  for (const ev of sorted) {
    if (groupEnd && ev.start < groupEnd) {
      group.push(ev);
      if (ev.end > groupEnd) groupEnd = ev.end;
    } else {
      flush();
      group = [ev];
      groupEnd = ev.end;
    }
  }
  flush();
  return conflicts;
}

/** Build the full briefing from merged sources. */
export function buildBriefing(input: BriefingInput): Briefing {
  const today = startOfDay(input.date);
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const todayEvents = input.calendar
    .filter((e) => isSameDay(e.start, today) || (e.start < today && e.end > today))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const conflicts = findConflicts(todayEvents);

  const overdueNotes = input.notes
    .filter((n) => !n.done && n.due && startOfDay(n.due) < today)
    .sort((a, b) => (a.due!.getTime() - b.due!.getTime()));

  const openPRs = input.gitRepos.flatMap((r) =>
    r.prs.filter((p) => p.state === 'open').map((p) => ({ ...p, repo: r.path }))
  ).sort((a, b) => (a.updatedAt?.getTime() ?? 0) - (b.updatedAt?.getTime() ?? 0));

  const unfinishedFocus = input.focus.filter((f) => !f.done && f.minutes < f.planned);

  const unpushedBranches = input.gitRepos.flatMap((r) =>
    r.branches.filter((b) => (b.ahead ?? 0) > 0).map((b) => ({ repo: r.path, name: b.name, ahead: b.ahead! }))
  );

  const items: ScoredItem[] = [];

  for (const n of overdueNotes) {
    const days = daysBetween(n.due!, today);
    const score = 40 + Math.min(days * 5, 30);
    items.push({
      id: `note-${n.file}-${n.line}`,
      kind: 'note',
      title: n.text,
      detail: `${n.file}:${n.line} — ${days} day${days === 1 ? '' : 's'} overdue`,
      action: 'Finish or reschedule this note',
      score,
      severity: severityFor(score),
      due: n.due,
    });
  }

  for (const p of openPRs) {
    const ageDays = p.updatedAt ? daysBetween(p.updatedAt, today) : 7;
    const score = 30 + (ageDays >= 7 ? 10 : 0);
    items.push({
      id: `pr-${p.repo}-${p.number}`,
      kind: 'pr',
      title: `PR #${p.number}: ${p.title}`,
      detail: `${p.repo} — ${ageDays} day${ageDays === 1 ? '' : 's'} since update`,
      action: 'Review or follow up on this PR',
      score,
      severity: severityFor(score),
    });
  }

  for (const f of unfinishedFocus) {
    const missing = f.planned - f.minutes;
    const score = 25 + Math.min(Math.floor(missing / 15) * 5, 20);
    items.push({
      id: `focus-${f.date}-${f.task}`,
      kind: 'focus',
      title: f.task,
      detail: `${f.date}: ${f.minutes}/${f.planned} min (${missing} min short)`,
      action: 'Resume or re-plan this focus block',
      score,
      severity: severityFor(score),
    });
  }

  for (const c of conflicts) {
    const titles = c.events.map((e) => e.title).join(' ↔ ');
    items.push({
      id: `conflict-${c.events.map((e) => e.uid ?? e.title).join('-')}`,
      kind: 'calendar',
      title: `Calendar conflict: ${titles}`,
      detail: `${c.overlapMinutes} min overlap`,
      action: 'Resolve the overlapping events',
      score: 20,
      severity: severityFor(20),
    });
  }

  for (const b of unpushedBranches) {
    const score = 15 + Math.min(b.ahead * 2, 10);
    items.push({
      id: `branch-${b.repo}-${b.name}`,
      kind: 'git',
      title: `${b.name}: ${b.ahead} unpushed commit${b.ahead === 1 ? '' : 's'}`,
      detail: b.repo,
      action: 'Push this branch',
      score,
      severity: severityFor(score),
    });
  }

  for (const e of todayEvents) {
    items.push({
      id: `event-${e.uid ?? e.title}-${e.start.getTime()}`,
      kind: 'calendar',
      title: e.title,
      detail: `${e.start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}–${e.end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      action: 'Attend / prepare',
      score: 10,
      severity: 'low',
    });
  }

  items.sort((a, b) => b.score - a.score);

  return {
    date: todayStr,
    todayEvents,
    conflicts,
    overdueNotes,
    openPRs,
    unfinishedFocus,
    unpushedBranches,
    items,
  };
}
