import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

export interface NoteItem {
  text: string;
  done: boolean;
  due?: Date;
  file: string;
  line: number;
}

const DUE_RE = /\(due\s+(\d{4}-\d{2}-\d{2})\)/i;
const CHECKBOX_RE = /^\s*[-*]\s*\[( |x|X)\]\s*(.*)$/;

export function parseNotes(text: string, file = 'note.md'): NoteItem[] {
  const items: NoteItem[] = [];
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  lines.forEach((raw, i) => {
    const m = CHECKBOX_RE.exec(raw);
    if (!m) return;
    const done = m[1].toLowerCase() === 'x';
    let text = m[2].trim();
    let due: Date | undefined;
    const dueMatch = DUE_RE.exec(text);
    if (dueMatch) {
      const d = new Date(dueMatch[1] + 'T00:00:00');
      if (!isNaN(d.getTime())) due = d;
      text = (text.slice(0, dueMatch.index) + text.slice(dueMatch.index + dueMatch[0].length)).trim();
    }
    items.push({ text, done, due, file, line: i + 1 });
  });
  return items;
}

export async function loadNotesFile(path: string): Promise<NoteItem[]> {
  const text = await readFile(path, 'utf8');
  return parseNotes(text, path);
}

export async function loadNotesDir(dir: string): Promise<NoteItem[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md')).sort();
  const items: NoteItem[] = [];
  for (const f of files) {
    items.push(...await loadNotesFile(join(dir, f)));
  }
  return items;
}
