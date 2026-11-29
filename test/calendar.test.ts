import { describe, it, expect } from 'vitest';
import { parseICS, parseCalendarJSON } from '../src/calendar.js';

describe('parseICS', () => {
  it('parses a minimal VEVENT', () => {
    const ics = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:evt-1
SUMMARY:1:1 with manager
DTSTART:20250106T140000
DTEND:20250106T150000
END:VEVENT
END:VCALENDAR`;
    const events = parseICS(ics);
    expect(events).toHaveLength(1);
    expect(events[0].title).toBe('1:1 with manager');
    expect(events[0].start.getHours()).toBe(14);
    expect(events[0].end.getHours()).toBe(15);
    expect(events[0].source).toBe('ics');
    expect(events[0].uid).toBe('evt-1');
  });

  it('handles folded lines and UTC times', () => {
    const ics = `BEGIN:VCALENDAR
BEGIN:VEVENT
SUMMARY:A very long event title that gets folded across two lines
DTSTART:20250106T140000Z
DTEND:20250106T150000Z
END:VEVENT
END:VCALENDAR`;
    const events = parseICS(ics);
    expect(events).toHaveLength(1);
    expect(events[0].start.getTime()).toBe(Date.UTC(2025, 0, 6, 14, 0, 0));
  });

  it('defaults end to one hour after start', () => {
    const ics = `BEGIN:VCALENDAR
BEGIN:VEVENT
SUMMARY:Solo
DTSTART:20250106T140000
END:VEVENT
END:VCALENDAR`;
    const events = parseICS(ics);
    expect(events[0].end.getTime() - events[0].start.getTime()).toBe(3600000);
  });
});

describe('parseCalendarJSON', () => {
  it('parses an array of events', () => {
    const json = JSON.stringify([
      { title: 'Standup', start: '2025-01-06T09:00:00', end: '2025-01-06T09:30:00' },
    ]);
    const events = parseCalendarJSON(json);
    expect(events).toHaveLength(1);
    expect(events[0].title).toBe('Standup');
    expect(events[0].source).toBe('json');
  });

  it('parses { events: [...] } wrapper and summary alias', () => {
    const json = JSON.stringify({ events: [{ summary: 'Review', startDate: '2025-01-06T10:00:00' }] });
    const events = parseCalendarJSON(json);
    expect(events[0].title).toBe('Review');
  });

  it('throws on missing start', () => {
    expect(() => parseCalendarJSON('[{"title":"x"}]')).toThrow();
  });
});
