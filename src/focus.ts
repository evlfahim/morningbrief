import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

export interface FocusEntry {
  date: string;
  task: string;
  minutes: number;
  planned: number;
  done: boolean;
}

interface RawFocus {
  date?: string;
  task?: string;
  title?: string;
  minutes?: number;
  planned?: number;
  plannedMinutes?: number;
  done?: boolean;
  completed?: boolean;
}

export function parseFocusLog(text: string): FocusEntry[] {
  const data = JSON.parse(text);
  const list: RawFocus[] = Array.isArray(data) ? data : (data.entries ?? data.log ?? []);
  return list.map((e, i) => {
    if (!e.date) throw new Error(`Focus entry #${i} missing date`);
    const minutes = Number(e.minutes ?? 0);
    const planned = Number(e.planned ?? e.plannedMinutes ?? 0);
    if (isNaN(minutes) || isNaN(planned)) throw new Error(`Focus entry #${i} has invalid minutes`);
    return {
      date: e.date,
      task: e.task ?? e.title ?? '(untitled)',
      minutes,
      planned,
      done: e.done ?? e.completed ?? false,
    };
  });
}

export async function loadFocusFile(path: string): Promise<FocusEntry[]> {
  return parseFocusLog(await readFile(path, 'utf8'));
}

export async function loadFocusDir(dir: string): Promise<FocusEntry[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  const entries: FocusEntry[] = [];
  for (const f of files) {
    entries.push(...await loadFocusFile(join(dir, f)));
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}
