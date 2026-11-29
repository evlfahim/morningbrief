import type { Briefing, ScoredItem } from './engine.js';

export interface PlanAction {
  rank: number;
  title: string;
  reason: string;
  action: string;
  kind: ScoredItem['kind'];
  score: number;
  severity: ScoredItem['severity'];
}

/** Build a concrete plan (top 3-5 actions) from a scored briefing. */
export function generatePlan(briefing: Briefing, maxItems = 5): PlanAction[] {
  // Prefer actionable items: notes, PRs, focus, conflicts, branches; drop plain today-event reminders unless nothing else.
  const actionable = briefing.items.filter((i) => i.kind !== 'calendar' || i.title.startsWith('Calendar conflict'));
  const pool = actionable.length > 0 ? actionable : briefing.items;
  const top = pool.slice(0, Math.max(3, Math.min(maxItems, 5)));
  return top.map((item, idx) => ({
    rank: idx + 1,
    title: item.title,
    reason: reasonFor(item),
    action: item.action,
    kind: item.kind,
    score: item.score,
    severity: item.severity,
  }));
}

/** Derive a human-readable, kind-specific reason for a scored item. */
function reasonFor(item: ScoredItem): string {
  switch (item.kind) {
    case 'note':
      return `Overdue note — ${item.detail}`;
    case 'pr':
      return `Open PR — ${item.detail}`;
    case 'focus':
      return `Focus block short of plan — ${item.detail}`;
    case 'calendar':
      return item.title.startsWith('Calendar conflict')
        ? `Schedule conflict — ${item.detail}`
        : `Today's event — ${item.detail}`;
    case 'git':
      return `Unpushed branch — ${item.title} (${item.detail})`;
    default:
      return item.detail;
  }
}
