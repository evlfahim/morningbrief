import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface CalendarEvent {
  title: string;
  start: Date;
  end: Date;
  source: 'json' | 'ics';
  uid?: string;
}

/** Unfold ICS lines (continuation lines start with a space). */
function unfold(text: string): string[] {
  const raw = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const lines: string[] = [];
  for (const line of raw) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && lines.length > 0) {
      lines[lines.length - 1] += line.slice(1);
    } else {
      lines.push(line);
    }
  }
  return lines;
}

function parseICSDateTime(value: string): Date {
  const v = value.trim();
  // Date-only: 20250106
  if (/^\d{8}$/.test(v)) {
    const y = +v.slice(0, 4), m = +v.slice(4, 6), d = +v.slice(6, 8);
    return new Date(y, m - 1, d);
  }
  // Local: 20250106T140000
  const local = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec(v);
  if (local) {
    return new Date(+local[1], +local[2] - 1, +local[3], +local[4], +local[5], +local[6]);
  }
  // UTC: 20250106T140000Z
  const utc = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(v);
  if (utc) {
    return new Date(Date.UTC(+utc[1], +utc[2] - 1, +utc[3], +utc[4], +utc[5], +utc[6]));
  }
  const d = new Date(v);
  if (isNaN(d.getTime())) throw new Error(`Unparseable ICS date: ${value}`);
  return d;
}

function parseICSProperty(line: string): { name: string; params: Record<string, string>; value: string } {
  const idx = line.indexOf(':');
  if (idx === -1) return { name: line.toUpperCase(), params: {}, value: '' };
  const head = line.slice(0, idx);
  const value = line.slice(idx + 1);
  const parts = head.split(';');
  const name = parts[0].toUpperCase();
  const params: Record<string, string> = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=');
    if (eq !== -1) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1);
  }
  return { name, params, value };
}

export function parseICS(text: string): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  let current: Record<string, string> | null = null;
  for (const line of unfold(text)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const upper = trimmed.toUpperCase();
    if (upper === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (upper === 'END:VEVENT') {
      if (current && current.DTSTART) {
        const start = parseICSDateTime(current.DTSTART);
        const end = current.DTEND ? parseICSDateTime(current.DTEND) : new Date(start.getTime() + 60 * 60 * 1000);
        events.push({
          title: current.SUMMARY ?? '(untitled)',
          start,
          end,
          source: 'ics',
          uid: current.UID,
        });
      }
      current = null;
      continue;
    }
    if (current) {
      const { name, value } = parseICSProperty(trimmed);
      if (name === 'SUMMARY' || name === 'DTSTART' || name === 'DTEND' || name === 'UID') {
        current[name] = value;
      }
    }
  }
  return events;
}

interface JSONEvent {
  title?: string;
  summary?: string;
  start?: string;
  startDate?: string;
  end?: string;
  endDate?: string;
  uid?: string;
}

export function parseCalendarJSON(text: string): CalendarEvent[] {
  const data = JSON.parse(text);
  const list: JSONEvent[] = Array.isArray(data) ? data : (data.events ?? data.items ?? []);
  return list.map((e, i) => {
    const startRaw = e.start ?? e.startDate;
    const endRaw = e.end ?? e.endDate;
    if (!startRaw) throw new Error(`JSON event #${i} missing start`);
    const start = new Date(startRaw);
    if (isNaN(start.getTime())) throw new Error(`JSON event #${i} has invalid start: ${startRaw}`);
    const end = endRaw ? new Date(endRaw) : new Date(start.getTime() + 60 * 60 * 1000);
    if (isNaN(end.getTime())) throw new Error(`JSON event #${i} has invalid end: ${endRaw}`);
    return {
      title: e.title ?? e.summary ?? '(untitled)',
      start,
      end,
      source: 'json' as const,
      uid: e.uid,
    };
  });
}

export async function loadCalendarFile(path: string): Promise<CalendarEvent[]> {
  const text = await readFile(path, 'utf8');
  if (path.toLowerCase().endsWith('.ics')) return parseICS(text);
  return parseCalendarJSON(text);
}

export async function loadCalendarDir(dir: string): Promise<CalendarEvent[]> {
  const { readdir } = await import('node:fs/promises');
  const files = await readdir(dir);
  const events: CalendarEvent[] = [];
  for (const f of files.sort()) {
    if (f.endsWith('.ics') || f.endsWith('.json')) {
      events.push(...await loadCalendarFile(join(dir, f)));
    }
  }
  return events.sort((a, b) => a.start.getTime() - b.start.getTime());
}
