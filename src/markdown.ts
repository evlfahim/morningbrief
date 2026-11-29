import type { Briefing, ScoredItem } from './engine.js';
import type { PlanAction } from './plan.js';

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function mdEscape(s: string): string {
  return s.replace(/([\\`*_{}[\]()#+\-.!|>])/g, '\\$1');
}

function itemLine(item: ScoredItem): string {
  return `- **[${item.severity.toUpperCase()}]** \`${item.kind}\` — ${mdEscape(item.title)} — ${mdEscape(item.detail)} → ${mdEscape(item.action)}`;
}

/** Render the briefing as Markdown (dual output alongside HTML). */
export function renderMarkdown(briefing: Briefing, plan: PlanAction[]): string {
  const lines: string[] = [];
  lines.push(`# MorningBrief — ${briefing.date}`);
  lines.push('');
  lines.push('## Today\'s plan');
  lines.push('');
  if (plan.length === 0) {
    lines.push('_Nothing urgent — enjoy the quiet morning._');
  } else {
    for (const p of plan) {
      lines.push(`${p.rank}. **${mdEscape(p.title)}**`);
      lines.push(`   - Why: ${mdEscape(p.reason)}`);
      lines.push(`   - Do: ${mdEscape(p.action)}`);
    }
  }
  lines.push('');
  lines.push('## Today\'s schedule');
  lines.push('');
  if (briefing.todayEvents.length === 0) {
    lines.push('_No events today._');
  } else {
    for (const e of briefing.todayEvents) {
      lines.push(`- ${fmtTime(e.start)}–${fmtTime(e.end)} — ${mdEscape(e.title)}`);
    }
  }
  lines.push('');
  lines.push('## All items');
  lines.push('');
  if (briefing.items.length === 0) {
    lines.push('_No items._');
  } else {
    for (const item of briefing.items) lines.push(itemLine(item));
  }
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push(`- Overdue notes: ${briefing.overdueNotes.length}`);
  lines.push(`- Open PRs: ${briefing.openPRs.length}`);
  lines.push(`- Unfinished focus blocks: ${briefing.unfinishedFocus.length}`);
  lines.push(`- Calendar conflicts: ${briefing.conflicts.length}`);
  lines.push(`- Unpushed branches: ${briefing.unpushedBranches.length}`);
  lines.push(`- Today's events: ${briefing.todayEvents.length}`);
  lines.push('');
  return lines.join('\n');
}
