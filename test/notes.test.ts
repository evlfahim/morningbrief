import { describe, it, expect } from 'vitest';
import { parseNotes } from '../src/notes.js';

describe('parseNotes', () => {
  it('parses checkboxes with due dates', () => {
    const md = `# Inbox
- [ ] Review PR #42 (due 2025-01-05)
- [x] Done item
- not a checkbox`;
    const items = parseNotes(md);
    expect(items).toHaveLength(2);
    expect(items[0].done).toBe(false);
    expect(items[0].text).toBe('Review PR #42');
    expect(items[0].due?.getFullYear()).toBe(2025);
    expect(items[1].done).toBe(true);
  });

  it('handles missing due date', () => {
    const items = parseNotes('- [ ] plain task');
    expect(items[0].due).toBeUndefined();
    expect(items[0].text).toBe('plain task');
  });
});
