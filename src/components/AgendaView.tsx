import React, { useMemo } from 'react';
import { CalendarPlus, MapPin, Repeat } from 'lucide-react';
import {
  CalendarCategory,
  CATEGORY_COLOR_MAP,
  EventInstance,
  RECURRENCE_LABELS,
} from '../types/calendar';
import {
  formatDuration,
  formatMinutes,
  fromDateKey,
  isSameDay,
} from '../utils/dateUtils';

interface AgendaViewProps {
  today: Date;
  use24Hour: boolean;
  events: EventInstance[];
  calendars: CalendarCategory[];
  searchQuery: string;
  onEventClick: (event: EventInstance) => void;
  onNewEvent: () => void;
}

export function AgendaView({
  today,
  use24Hour,
  events,
  calendars,
  searchQuery,
  onEventClick,
  onNewEvent,
}: AgendaViewProps) {
  const calendarMap = useMemo(() => new Map(calendars.map((c) => [c.id, c])), [calendars]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        (ev.location && ev.location.toLowerCase().includes(q)) ||
        (ev.description && ev.description.toLowerCase().includes(q))
    );
  }, [events, searchQuery]);

  const groupedByDate = useMemo(() => {
    const groups: { dateKey: string; date: Date; items: EventInstance[] }[] = [];
    const map = new Map<string, EventInstance[]>();
    for (const ev of filtered) {
      const list = map.get(ev.occurrenceDate) ?? [];
      list.push(ev);
      map.set(ev.occurrenceDate, list);
    }
    for (const [dateKey, items] of map.entries()) {
      groups.push({ dateKey, date: fromDateKey(dateKey), items });
    }
    return groups.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [filtered]);

  if (groupedByDate.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white dark:bg-slate-950 text-center">
        <div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 mb-4">
          <CalendarPlus className="h-5 w-5" />
        </div>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          {searchQuery.trim() ? 'No matching events in this range' : 'No upcoming events scheduled'}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
          {searchQuery.trim()
            ? 'Try adjusting your search keywords or enabling hidden calendars in the sidebar.'
            : 'Events scheduled in the next 30 days will appear here in chronological order.'}
        </p>
        <button
          type="button"
          onClick={onNewEvent}
          className="mt-5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
        >
          Schedule an Event
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-950">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 divide-y divide-slate-200/80 dark:divide-slate-800/80">
        {groupedByDate.map((group) => {
          const isToday = isSameDay(group.date, today);
          const weekday = group.date.toLocaleDateString('en-US', { weekday: 'short' });
          const monthDay = group.date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });

          return (
            <section
              key={group.dateKey}
              className="py-5 first:pt-1 grid grid-cols-1 sm:grid-cols-[152px_1fr] gap-3 sm:gap-6"
            >
              {/* Date Gutter */}
              <div className="flex sm:flex-col items-baseline sm:items-start gap-2 sm:gap-0.5 pt-0.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-display text-sm font-semibold tabular-nums ${
                      isToday
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {monthDay}
                  </span>
                  {isToday && (
                    <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      · Today
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {weekday}, {group.date.getFullYear()}
                </span>
              </div>

              {/* Day's Events List */}
              <div className="space-y-2">
                {group.items.map((ev) => {
                  const cal = calendarMap.get(ev.calendarId);
                  const style = CATEGORY_COLOR_MAP[cal?.color ?? 'blue'];
                  return (
                    <button
                      key={ev.instanceId}
                      type="button"
                      onClick={() => onEventClick(ev)}
                      className="w-full text-left px-4 py-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      {/* Time Column */}
                      <div className="w-36 shrink-0 flex items-center gap-2 pt-0.5">
                        <span
                          className={`h-2 w-2 rounded-xs shrink-0 ${style.swatch}`}
                          aria-hidden="true"
                        />
                        <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {ev.allDay
                            ? 'All day'
                            : `${formatMinutes(ev.startMinutes, use24Hour)} – ${formatMinutes(ev.endMinutes, use24Hour)}`}
                        </span>
                      </div>

                      {/* Details Column */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {ev.title}
                          </h3>
                          {!ev.allDay && (
                            <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                              {formatDuration(ev.startMinutes, ev.endMinutes)}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{cal?.name ?? 'Calendar'}</span>
                          {ev.location && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 truncate max-w-xs">
                                <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                                <span className="truncate">{ev.location}</span>
                              </span>
                            </>
                          )}
                          {ev.recurrence !== 'none' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Repeat className="h-3 w-3 shrink-0 text-slate-400" />
                                {RECURRENCE_LABELS[ev.recurrence]}
                              </span>
                            </>
                          )}
                        </div>

                        {ev.description && (
                          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
