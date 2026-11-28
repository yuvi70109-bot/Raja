import React, { useMemo, useState } from 'react';
import { Plus, Repeat, X } from 'lucide-react';
import {
  CalendarCategory,
  CATEGORY_COLOR_MAP,
  EventInstance,
} from '../types/calendar';
import {
  formatMinutes,
  formatReadableDate,
  getMonthGridDays,
  isSameDay,
  MONTHS_SHORT,
  toDateKey,
  WEEKDAYS_MON,
  WEEKDAYS_SUN,
} from '../utils/dateUtils';

interface MonthViewProps {
  anchorDate: Date;
  today: Date;
  weekStartsOnMonday: boolean;
  use24Hour: boolean;
  events: EventInstance[];
  calendars: CalendarCategory[];
  onSelectDate: (date: Date) => void;
  onQuickCreate: (dateKey: string) => void;
  onEventClick: (event: EventInstance) => void;
  onMoveEventDate: (baseEventId: string, newDateKey: string) => void;
}

const MAX_VISIBLE_PER_CELL = 3;

export function MonthView({
  anchorDate,
  today,
  weekStartsOnMonday,
  use24Hour,
  events,
  calendars,
  onSelectDate,
  onQuickCreate,
  onEventClick,
  onMoveEventDate,
}: MonthViewProps) {
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const [overflowDateKey, setOverflowDateKey] = useState<string | null>(null);

  const days = useMemo(
    () => getMonthGridDays(anchorDate.getFullYear(), anchorDate.getMonth(), weekStartsOnMonday),
    [anchorDate, weekStartsOnMonday]
  );

  const weekdays = weekStartsOnMonday ? WEEKDAYS_MON : WEEKDAYS_SUN;
  const calendarMap = useMemo(() => new Map(calendars.map((c) => [c.id, c])), [calendars]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventInstance[]>();
    for (const ev of events) {
      const list = map.get(ev.occurrenceDate) ?? [];
      list.push(ev);
      map.set(ev.occurrenceDate, list);
    }
    return map;
  }, [events]);

  const overflowEvents = overflowDateKey ? eventsByDate.get(overflowDateKey) ?? [] : [];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-slate-950 relative">
      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-slate-900/40">
        {weekdays.map((dayName) => (
          <div
            key={dayName}
            className="px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 border-r last:border-r-0 border-slate-200/70 dark:border-slate-800/80"
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* 6x7 Month Grid */}
      <div className="flex-1 grid grid-cols-7 grid-rows-6 min-h-0">
        {days.map((day) => {
          const dateKey = toDateKey(day);
          const isCurrentMonth = day.getMonth() === anchorDate.getMonth();
          const isToday = isSameDay(day, today);
          const isSelected = isSameDay(day, anchorDate);
          const dayEvents = eventsByDate.get(dateKey) ?? [];
          const visibleEvents = dayEvents.slice(0, MAX_VISIBLE_PER_CELL);
          const hiddenCount = Math.max(0, dayEvents.length - MAX_VISIBLE_PER_CELL);
          const isDragOver = dragOverDate === dateKey;

          return (
            <div
              key={dateKey}
              onClick={() => onSelectDate(day)}
              onDoubleClick={() => onQuickCreate(dateKey)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverDate !== dateKey) setDragOverDate(dateKey);
              }}
              onDragLeave={() => {
                if (dragOverDate === dateKey) setDragOverDate(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverDate(null);
                const eventId = e.dataTransfer.getData('text/daybook-event-id');
                if (eventId) {
                  onMoveEventDate(eventId, dateKey);
                }
              }}
              className={`group relative flex flex-col min-h-[104px] p-1.5 sm:p-2 border-r border-b border-slate-200/80 dark:border-slate-800/90 transition-colors overflow-hidden ${
                isDragOver
                  ? 'bg-blue-50/70 dark:bg-blue-950/40'
                  : isCurrentMonth
                  ? 'bg-white dark:bg-slate-950 hover:bg-slate-50/60 dark:hover:bg-slate-900/40'
                  : 'bg-slate-50/60 dark:bg-slate-900/35'
              } ${
                isSelected && !isToday
                  ? 'ring-1 ring-inset ring-slate-300 dark:ring-slate-700'
                  : ''
              }`}
            >
              {/* Cell Date Header */}
              <div className="flex items-center justify-between mb-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectDate(day);
                  }}
                  className={`inline-flex items-center justify-center text-xs font-mono tabular-nums transition-colors ${
                    isToday
                      ? 'h-6 min-w-6 px-1.5 rounded-md bg-blue-600 text-white font-semibold'
                      : isCurrentMonth
                      ? 'h-6 px-1 rounded-md text-slate-800 dark:text-slate-200 font-medium hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      : 'h-6 px-1 rounded-md text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {day.getDate() === 1 && !isToday
                    ? `${MONTHS_SHORT[day.getMonth()]} 1`
                    : day.getDate()}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickCreate(dateKey);
                  }}
                  aria-label={`Add event on ${dateKey}`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 h-5 w-5 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-opacity"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>

              {/* Events Stack */}
              <div className="flex-1 space-y-1 min-h-0 overflow-hidden">
                {visibleEvents.map((ev) => {
                  const cal = calendarMap.get(ev.calendarId);
                  const style = CATEGORY_COLOR_MAP[cal?.color ?? 'blue'];

                  return (
                    <button
                      key={ev.instanceId}
                      type="button"
                      draggable={!ev.isRecurringInstance}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/daybook-event-id', ev.baseEventId);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEventClick(ev);
                      }}
                      className={`w-full text-left px-1.5 py-0.5 rounded-[5px] border text-[11px] leading-snug flex items-center gap-1.5 transition-colors cursor-pointer ${style.surface} ${style.surfaceHover} ${style.border} ${style.text}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${style.dot}`}
                        aria-hidden="true"
                      />
                      {!ev.allDay && (
                        <span
                          className={`font-mono tabular-nums text-[10px] shrink-0 hidden sm:inline ${style.subtext}`}
                        >
                          {formatMinutes(ev.startMinutes, use24Hour).replace(':00', '')}
                        </span>
                      )}
                      <span className="font-medium truncate flex-1">{ev.title}</span>
                      {ev.recurrence !== 'none' && (
                        <Repeat
                          className={`h-2.5 w-2.5 shrink-0 opacity-60 hidden md:inline`}
                          aria-label="Recurring"
                        />
                      )}
                    </button>
                  );
                })}

                {hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOverflowDateKey(dateKey);
                    }}
                    className="w-full text-left px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded transition-colors tabular-nums"
                  >
                    +{hiddenCount} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Overflow Day Modal */}
      {overflowDateKey && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/35 backdrop-blur-[1px]"
          onClick={() => setOverflowDateKey(null)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {formatReadableDate(overflowDateKey)}
              </h3>
              <button
                type="button"
                onClick={() => setOverflowDateKey(null)}
                aria-label="Close day events"
                className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 max-h-80 overflow-y-auto space-y-1.5">
              {overflowEvents.map((ev) => {
                const cal = calendarMap.get(ev.calendarId);
                const style = CATEGORY_COLOR_MAP[cal?.color ?? 'blue'];
                return (
                  <button
                    key={ev.instanceId}
                    type="button"
                    onClick={() => {
                      setOverflowDateKey(null);
                      onEventClick(ev);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors flex items-center justify-between gap-3 ${style.surface} ${style.surfaceHover} ${style.border} ${style.text}`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{ev.title}</p>
                      <p className={`text-[11px] font-mono tabular-nums mt-0.5 ${style.subtext}`}>
                        {ev.allDay
                          ? 'All day'
                          : `${formatMinutes(ev.startMinutes, use24Hour)} – ${formatMinutes(ev.endMinutes, use24Hour)}`}
                      </p>
                    </div>
                    <span className={`text-[11px] shrink-0 ${style.subtext}`}>
                      {cal?.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const target = overflowDateKey;
                  setOverflowDateKey(null);
                  onQuickCreate(target);
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                Add event on this day
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
