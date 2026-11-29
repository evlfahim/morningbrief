import { describe, it, expect } from 'vitest';
import { parseFocusLog } from '../src/focus.js';

describe('parseFocusLog', () => {
  it('parses array format', () => {
    const entries = parseFocusLog(JSON.stringify([
      { date: '2025-01-06', task: 'Engine', minutes: 45, planned: 90, done: false },
    ]));
    expect(entries).toHaveLength(1);
    expect(entries[0].task).toBe('Engine');
    expect(entries[0].planned).toBe(90);
  });

  it('parses wrapper format with aliases', () => {
    const entries = parseFocusLog(JSON.stringify({ entries: [
      { date: '2025-01-05', title: 'Triage', minutes: 30, plannedMinutes: 30, completed: true },
    ] }));
    expect(entries[0].task).toBe('Triage');
    expect(entries[0].planned).toBe(30);
    expect(entries[0].done).toBe(true);
  });

  it('throws on missing date', () => {
    expect(() => parseFocusLog(JSON.stringify([{ task: 'x', minutes: 1 }]))).toThrow();
  });
});
