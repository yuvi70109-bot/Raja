import { CalendarEvent, EventInstance, PositionedEvent, RecurrenceFrequency } from '../types/calendar';

export const WEEKDAYS_SUN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WEEKDAYS_SHORT_SUN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
export const WEEKDAYS_SHORT_MON = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** Format a local Date into YYYY-MM-DD without UTC drift */
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse YYYY-MM-DD into a local Date at midnight */
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  return next;
}

export function addMonths(date: Date, months: number): Date {
  const targetMonth = date.getMonth() + months;
  const result = new Date(date.getFullYear(), targetMonth, 1);
  const maxDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(date.getDate(), maxDay));
  return result;
}

export function startOfWeek(date: Date, weekStartsOnMonday: boolean): Date {
  const day = date.getDay();
  const diff = weekStartsOnMonday ? (day === 0 ? -6 : 1 - day) : -day;
  return addDays(date, diff);
}

export function getWeekDays(date: Date, weekStartsOnMonday: boolean): Date[] {
  const start = startOfWeek(date, weekStartsOnMonday);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Always returns 42 days (6 rows x 7 cols) for stable non-jumping month grids */
export function getMonthGridDays(year: number, month: number, weekStartsOnMonday: boolean): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const gridStart = startOfWeek(firstOfMonth, weekStartsOnMonday);
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
}

/** Format minutes from midnight (0-1440) into "9:00 AM" or "09:00" */
export function formatMinutes(minutes: number, use24Hour = false): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(minutes)));
  const h24 = Math.floor(clamped / 60) % 24;
  const mins = clamped % 60;
  if (use24Hour) {
    if (clamped === 1440) return '24:00';
    return `${String(h24).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return mins === 0 ? `${h12}:00 ${period}` : `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

/** Compact hour label for time axis e.g. "9 AM" or "09:00" */
export function formatHourAxis(hour: number, use24Hour = false): string {
  if (use24Hour) {
    return `${String(hour).padStart(2, '0')}:00`;
  }
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  return hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
}

export function formatTimeRange(startMinutes: number, endMinutes: number, use24Hour = false): string {
  return `${formatMinutes(startMinutes, use24Hour)} – ${formatMinutes(endMinutes, use24Hour)}`;
}

export function minutesToTimeInput(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, minutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function timeInputToMinutes(value: string): number {
  const [h, m] = value.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 540;
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export function formatDuration(startMinutes: number, endMinutes: number): string {
  const diff = Math.max(15, endMinutes - startMinutes);
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatHeaderRange(
  view: 'month' | 'week' | 'day' | 'agenda',
  anchorDate: Date,
  weekStartsOnMonday: boolean
): string {
  if (view === 'month') {
    return `${MONTHS[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`;
  }
  if (view === 'day') {
    return anchorDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }
  if (view === 'agenda') {
    const end = addDays(anchorDate, 29);
    if (anchorDate.getMonth() === end.getMonth()) {
      return `${MONTHS_SHORT[anchorDate.getMonth()]} ${anchorDate.getDate()} – ${end.getDate()}, ${anchorDate.getFullYear()}`;
    }
    if (anchorDate.getFullYear() === end.getFullYear()) {
      return `${MONTHS_SHORT[anchorDate.getMonth()]} ${anchorDate.getDate()} – ${MONTHS_SHORT[end.getMonth()]} ${end.getDate()}, ${anchorDate.getFullYear()}`;
    }
    return `${MONTHS_SHORT[anchorDate.getMonth()]} ${anchorDate.getDate()}, ${anchorDate.getFullYear()} – ${MONTHS_SHORT[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
  }
  const week = getWeekDays(anchorDate, weekStartsOnMonday);
  const start = week[0];
  const end = week[6];
  if (start.getMonth() === end.getMonth()) {
    return `${MONTHS[start.getMonth()]} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`;
  }
  if (start.getFullYear() === end.getFullYear()) {
    return `${MONTHS_SHORT[start.getMonth()]} ${start.getDate()} – ${MONTHS_SHORT[end.getMonth()]} ${end.getDate()}, ${start.getFullYear()}`;
  }
  return `${MONTHS_SHORT[start.getMonth()]} ${start.getDate()}, ${start.getFullYear()} – ${MONTHS_SHORT[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
}

export function formatReadableDate(dateKey: string): string {
  const date = fromDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/** Expand recurring & multi-day events into concrete instances within [rangeStartKey, rangeEndKey] inclusive */
export function expandEventsForRange(
  events: CalendarEvent[],
  rangeStartKey: string,
  rangeEndKey: string
): EventInstance[] {
  const rangeStart = fromDateKey(rangeStartKey);
  const rangeEnd = fromDateKey(rangeEndKey);
  const instances: EventInstance[] = [];

  for (const ev of events) {
    const baseStart = fromDateKey(ev.date);
    const untilDate = ev.recurrenceUntil ? fromDateKey(ev.recurrenceUntil) : null;
    const effectiveEnd = untilDate && untilDate < rangeEnd ? untilDate : rangeEnd;

    if (ev.recurrence === 'none') {
      const evEnd = ev.allDay && ev.endDate ? fromDateKey(ev.endDate) : baseStart;
      let cursor = new Date(baseStart);
      while (cursor <= evEnd) {
        if (cursor >= rangeStart && cursor <= rangeEnd) {
          const occKey = toDateKey(cursor);
          instances.push({
            ...ev,
            instanceId: `${ev.id}::${occKey}`,
            baseEventId: ev.id,
            occurrenceDate: occKey,
            isRecurringInstance: false,
          });
        }
        cursor = addDays(cursor, 1);
      }
      continue;
    }

    if (baseStart > effectiveEnd) continue;

    // Generate recurring occurrences
    let cursor = new Date(baseStart);
    let safety = 0;
    const maxIterations = 800;

    // Fast-forward cursor near rangeStart for daily/weekly to avoid long loops
    if (cursor < rangeStart) {
      const diffDays = Math.floor((rangeStart.getTime() - cursor.getTime()) / 86400000);
      if (ev.recurrence === 'daily' && diffDays > 0) {
        cursor = addDays(cursor, diffDays);
      } else if (ev.recurrence === 'weekly' && diffDays >= 7) {
        const weeks = Math.floor(diffDays / 7);
        cursor = addDays(cursor, weeks * 7);
      }
    }

    while (cursor <= effectiveEnd && safety < maxIterations) {
      safety++;
      if (cursor >= rangeStart) {
        const occKey = toDateKey(cursor);
        instances.push({
          ...ev,
          instanceId: `${ev.id}::${occKey}`,
          baseEventId: ev.id,
          occurrenceDate: occKey,
          isRecurringInstance: occKey !== ev.date,
        });
      }

      if (ev.recurrence === 'daily') {
        cursor = addDays(cursor, 1);
      } else if (ev.recurrence === 'weekly') {
        cursor = addDays(cursor, 7);
      } else if (ev.recurrence === 'monthly') {
        const nextMonth = cursor.getMonth() + 1;
        const nextYear = cursor.getFullYear() + Math.floor(nextMonth / 12);
        const normMonth = nextMonth % 12;
        const targetDay = baseStart.getDate();
        const maxDay = new Date(nextYear, normMonth + 1, 0).getDate();
        cursor = new Date(nextYear, normMonth, Math.min(targetDay, maxDay));
      } else if (ev.recurrence === 'yearly') {
        const nextYear = cursor.getFullYear() + 1;
        const maxDay = new Date(nextYear, baseStart.getMonth() + 1, 0).getDate();
        cursor = new Date(nextYear, baseStart.getMonth(), Math.min(baseStart.getDate(), maxDay));
      }
    }
  }

  return instances.sort((a, b) => {
    if (a.occurrenceDate !== b.occurrenceDate) {
      return a.occurrenceDate.localeCompare(b.occurrenceDate);
    }
    if (a.allDay !== b.allDay) {
      return a.allDay ? -1 : 1;
    }
    if (a.startMinutes !== b.startMinutes) {
      return a.startMinutes - b.startMinutes;
    }
    return b.endMinutes - a.endMinutes;
  });
}

/**
 * Interval layout algorithm for overlapping timed events in a single day column.
 * Groups connected overlapping clusters and assigns non-overlapping sub-columns.
 */
export function layoutOverlappingEvents(dayEvents: EventInstance[]): PositionedEvent[] {
  const timed = dayEvents
    .filter((e) => !e.allDay)
    .sort((a, b) => {
      if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
      return b.endMinutes - a.endMinutes;
    });

  if (timed.length === 0) return [];

  // Partition into overlap clusters
  const clusters: EventInstance[][] = [];
  let currentCluster: EventInstance[] = [];
  let clusterEnd = -1;

  for (const ev of timed) {
    const effectiveEnd = Math.max(ev.endMinutes, ev.startMinutes + 25);
    if (currentCluster.length === 0 || ev.startMinutes < clusterEnd) {
      currentCluster.push(ev);
      clusterEnd = Math.max(clusterEnd, effectiveEnd);
    } else {
      clusters.push(currentCluster);
      currentCluster = [ev];
      clusterEnd = effectiveEnd;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  const positioned: PositionedEvent[] = [];

  for (const cluster of clusters) {
    const columnEnds: number[] = [];
    const assignments: { event: EventInstance; column: number }[] = [];

    for (const ev of cluster) {
      const effectiveEnd = Math.max(ev.endMinutes, ev.startMinutes + 25);
      let placedCol = -1;
      for (let c = 0; c < columnEnds.length; c++) {
        if (columnEnds[c] <= ev.startMinutes) {
          placedCol = c;
          columnEnds[c] = effectiveEnd;
          break;
        }
      }
      if (placedCol === -1) {
        placedCol = columnEnds.length;
        columnEnds.push(effectiveEnd);
      }
      assignments.push({ event: ev, column: placedCol });
    }

    const totalColumns = columnEnds.length;
    for (const item of assignments) {
      positioned.push({
        event: item.event,
        column: item.column,
        totalColumns,
      });
    }
  }

  return positioned;
}

/** Export events to standards-compliant .ics iCalendar text */
export function exportEventsToICS(events: CalendarEvent[]): string {
  const escapeICS = (str: string) =>
    str
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const formatDateCompact = (dateKey: string) => dateKey.replace(/-/g, '');
  const formatDateTimeLocal = (dateKey: string, minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${formatDateCompact(dateKey)}T${pad2(h)}${pad2(m)}00`;
  };

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Daybook//Calendar//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const ev of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@daybook.local`);
    if (ev.allDay) {
      const endKey = ev.endDate ? toDateKey(addDays(fromDateKey(ev.endDate), 1)) : toDateKey(addDays(fromDateKey(ev.date), 1));
      lines.push(`DTSTART;VALUE=DATE:${formatDateCompact(ev.date)}`);
      lines.push(`DTEND;VALUE=DATE:${formatDateCompact(endKey)}`);
    } else {
      lines.push(`DTSTART:${formatDateTimeLocal(ev.date, ev.startMinutes)}`);
      lines.push(`DTEND:${formatDateTimeLocal(ev.date, ev.endMinutes)}`);
    }
    lines.push(`SUMMARY:${escapeICS(ev.title)}`);
    if (ev.location) lines.push(`LOCATION:${escapeICS(ev.location)}`);
    if (ev.description) lines.push(`DESCRIPTION:${escapeICS(ev.description)}`);
    if (ev.recurrence !== 'none') {
      const freqMap: Record<Exclude<RecurrenceFrequency, 'none'>, string> = {
        daily: 'DAILY',
        weekly: 'WEEKLY',
        monthly: 'MONTHLY',
        yearly: 'YEARLY',
      };
      let rrule = `RRULE:FREQ=${freqMap[ev.recurrence]}`;
      if (ev.recurrenceUntil) {
        rrule += `;UNTIL=${formatDateCompact(ev.recurrenceUntil)}T235959`;
      }
      lines.push(rrule);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Parse basic VEVENT blocks from an uploaded .ics file */
export function parseICSContent(content: string, defaultCalendarId: string): CalendarEvent[] {
  const unfolded = content.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  const imported: CalendarEvent[] = [];

  const unescapeICS = (str: string) =>
    str
      .replace(/\\n/g, '\n')
      .replace(/\\,/g, ',')
      .replace(/\\;/g, ';')
      .replace(/\\\\/g, '\\');

  const parseDateVal = (raw: string): { date: string; minutes: number; isDateOnly: boolean } | null => {
    const clean = raw.trim().replace(/Z$/, '');
    const match = clean.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
    if (!match) return null;
    const [, y, mo, d, h, mi] = match;
    const date = `${y}-${mo}-${d}`;
    if (h === undefined) {
      return { date, minutes: 0, isDateOnly: true };
    }
    return { date, minutes: Number(h) * 60 + Number(mi || 0), isDateOnly: false };
  };

  for (const block of blocks) {
    const endIdx = block.indexOf('END:VEVENT');
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block;
    const lines = body.split(/\r?\n/);

    let title = '';
    let location = '';
    let description = '';
    let startParsed: { date: string; minutes: number; isDateOnly: boolean } | null = null;
    let endParsed: { date: string; minutes: number; isDateOnly: boolean } | null = null;
    let recurrence: RecurrenceFrequency = 'none';

    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const key = line.slice(0, colonIdx).toUpperCase();
      const val = line.slice(colonIdx + 1);

      if (key === 'SUMMARY') title = unescapeICS(val);
      else if (key === 'LOCATION') location = unescapeICS(val);
      else if (key === 'DESCRIPTION') description = unescapeICS(val);
      else if (key.startsWith('DTSTART')) startParsed = parseDateVal(val);
      else if (key.startsWith('DTEND')) endParsed = parseDateVal(val);
      else if (key === 'RRULE') {
        if (val.includes('FREQ=DAILY')) recurrence = 'daily';
        else if (val.includes('FREQ=WEEKLY')) recurrence = 'weekly';
        else if (val.includes('FREQ=MONTHLY')) recurrence = 'monthly';
        else if (val.includes('FREQ=YEARLY')) recurrence = 'yearly';
      }
    }

    if (!title || !startParsed) continue;

    const allDay = startParsed.isDateOnly;
    const startMinutes = allDay ? 0 : startParsed.minutes;
    const endMinutes = allDay
      ? 1440
      : endParsed && !endParsed.isDateOnly && endParsed.minutes > startParsed.minutes
      ? endParsed.minutes
      : Math.min(1440, startMinutes + 60);

    imported.push({
      id: `ics-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      date: startParsed.date,
      startMinutes,
      endMinutes,
      allDay,
      calendarId: defaultCalendarId,
      location: location || undefined,
      description: description || undefined,
      recurrence,
    });
  }

  return imported;
}
