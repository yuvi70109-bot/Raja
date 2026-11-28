import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, MapPin, Plus, Repeat } from 'lucide-react';
import {
  CalendarCategory,
  CATEGORY_COLOR_MAP,
  EventInstance,
} from '../types/calendar';
import {
  formatDuration,
  formatHourAxis,
  formatMinutes,
  getWeekDays,
  isSameDay,
  layoutOverlappingEvents,
  toDateKey,
} from '../utils/dateUtils';

interface TimeGridViewProps {
  mode: 'week' | 'day';
  anchorDate: Date;
  today: Date;
  weekStartsOnMonday: boolean;
  use24Hour: boolean;
  events: EventInstance[];
  calendars: CalendarCategory[];
  onSelectDate: (date: Date) => void;
  onEventClick: (event: EventInstance) => void;
  onCreateSlot: (dateKey: string, startMinutes: number, endMinutes: number) => void;
  onMoveEventTime: (baseEventId: string, newDateKey: string, newStartMinutes: number) => void;
  onResizeEvent: (baseEventId: string, newEndMinutes: number) => void;
  onQuickAddTitle: (dateKey: string, title: string, startMinutes: number, endMinutes: number) => void;
}

const HOUR_HEIGHT = 60; // 1px per minute for crisp exact alignment
const SNAP_MINUTES = 15;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

function snapMinutes(raw: number): number {
  return Math.max(0, Math.min(1440, Math.round(raw / SNAP_MINUTES) * SNAP_MINUTES));
}

export function TimeGridView({
  mode,
  anchorDate,
  today,
  weekStartsOnMonday,
  use24Hour,
  events,
  calendars,
  onSelectDate,
  onEventClick,
  onCreateSlot,
  onMoveEventTime,
  onResizeEvent,
  onQuickAddTitle,
}: TimeGridViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);

  const [nowMinutes, setNowMinutes] = useState(() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  });

  // Drag-to-create state
  const [creatingSlot, setCreatingSlot] = useState<{
    dateKey: string;
    anchorMinutes: number;
    currentMinutes: number;
  } | null>(null);

  // Drag-to-resize state
  const [resizing, setResizing] = useState<{
    baseEventId: string;
    dateKey: string;
    startMinutes: number;
    previewEndMinutes: number;
  } | null>(null);

  // HTML5 drag-to-move preview
  const [dragHoverSlot, setDragHoverSlot] = useState<{
    dateKey: string;
    minutes: number;
  } | null>(null);

  // Quick-add input for Day view companion panel
  const [quickTitle, setQuickTitle] = useState('');
  const [quickStart, setQuickStart] = useState(9 * 60);

  // Update live clock needle every minute
  useEffect(() => {
    const timer = window.setInterval(() => {
      const n = new Date();
      setNowMinutes(n.getHours() * 60 + n.getMinutes());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Scroll to 7:30 AM on initial mount
  useEffect(() => {
    if (!hasScrolledRef.current && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 7.5 * HOUR_HEIGHT;
      hasScrolledRef.current = true;
    }
  }, []);

  const days = useMemo(() => {
    if (mode === 'day') return [anchorDate];
    return getWeekDays(anchorDate, weekStartsOnMonday);
  }, [mode, anchorDate, weekStartsOnMonday]);

  const calendarMap = useMemo(() => new Map(calendars.map((c) => [c.id, c])), [calendars]);

  const { allDayByDate, positionedByDate } = useMemo(() => {
    const allDay = new Map<string, EventInstance[]>();
    const timed = new Map<string, EventInstance[]>();

    for (const ev of events) {
      if (ev.allDay) {
        const list = allDay.get(ev.occurrenceDate) ?? [];
        list.push(ev);
        allDay.set(ev.occurrenceDate, list);
      } else {
        const list = timed.get(ev.occurrenceDate) ?? [];
        list.push(ev);
        timed.set(ev.occurrenceDate, list);
      }
    }

    const positioned = new Map<string, ReturnType<typeof layoutOverlappingEvents>>();
    for (const [dateKey, list] of timed.entries()) {
      positioned.set(dateKey, layoutOverlappingEvents(list));
    }

    return { allDayByDate: allDay, positionedByDate: positioned };
  }, [events]);

  const hasAnyAllDay = useMemo(() => {
    return days.some((d) => (allDayByDate.get(toDateKey(d))?.length ?? 0) > 0);
  }, [days, allDayByDate]);

  // Global pointer handlers for drag-to-create and resize
  useEffect(() => {
    if (!creatingSlot && !resizing) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!scrollContainerRef.current) return;
      const gridEl = scrollContainerRef.current.querySelector('[data-time-grid-body="true"]');
      if (!gridEl) return;
      const rect = gridEl.getBoundingClientRect();
      const rawMinutes = ((e.clientY - rect.top) / HOUR_HEIGHT) * 60;
      const snapped = snapMinutes(rawMinutes);

      if (creatingSlot) {
        setCreatingSlot((prev) => (prev ? { ...prev, currentMinutes: snapped } : null));
      } else if (resizing) {
        const minEnd = Math.min(1440, resizing.startMinutes + 15);
        const clampedEnd = Math.max(minEnd, Math.min(1440, snapped));
        setResizing((prev) => (prev ? { ...prev, previewEndMinutes: clampedEnd } : null));
      }
    };

    const handlePointerUp = () => {
      if (creatingSlot) {
        const start = Math.min(creatingSlot.anchorMinutes, creatingSlot.currentMinutes);
        const end = Math.max(creatingSlot.anchorMinutes, creatingSlot.currentMinutes);
        const finalEnd = end - start < 15 ? Math.min(1440, start + 60) : end;
        onCreateSlot(creatingSlot.dateKey, start, finalEnd);
        setCreatingSlot(null);
      } else if (resizing) {
        onResizeEvent(resizing.baseEventId, resizing.previewEndMinutes);
        setResizing(null);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [creatingSlot, resizing, onCreateSlot, onResizeEvent]);

  // Day summary stats for Day mode right rail
  const activeDayKey = toDateKey(anchorDate);
  const activeDayStats = useMemo(() => {
    if (mode !== 'day') return null;
    const dayTimed = events
      .filter((e) => e.occurrenceDate === activeDayKey && !e.allDay)
      .sort((a, b) => a.startMinutes - b.startMinutes);
    const dayAllDay = events.filter((e) => e.occurrenceDate === activeDayKey && e.allDay);

    // Compute union of busy intervals for accurate scheduled time
    let totalBusyMinutes = 0;
    const merged: [number, number][] = [];
    for (const ev of dayTimed) {
      if (merged.length === 0 || ev.startMinutes > merged[merged.length - 1][1]) {
        merged.push([ev.startMinutes, ev.endMinutes]);
      } else {
        merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], ev.endMinutes);
      }
    }
    for (const [s, e] of merged) {
      totalBusyMinutes += Math.max(0, e - s);
    }

    // Find open focus blocks between 8:00 AM and 6:00 PM
    const workStart = 8 * 60;
    const workEnd = 18 * 60;
    const freeBlocks: { start: number; end: number }[] = [];
    let cursor = workStart;
    for (const [s, e] of merged) {
      if (e <= workStart) continue;
      if (s >= workEnd) break;
      const clippedStart = Math.max(s, workStart);
      if (clippedStart - cursor >= 30) {
        freeBlocks.push({ start: cursor, end: clippedStart });
      }
      cursor = Math.max(cursor, Math.min(e, workEnd));
    }
    if (workEnd - cursor >= 30) {
      freeBlocks.push({ start: cursor, end: workEnd });
    }

    return {
      totalEvents: dayTimed.length + dayAllDay.length,
      totalBusyMinutes,
      freeBlocks: freeBlocks.slice(0, 4),
    };
  }, [mode, events, activeDayKey]);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    onQuickAddTitle(activeDayKey, trimmed, quickStart, Math.min(1440, quickStart + 60));
    setQuickTitle('');
  };

  return (
    <div className="flex-1 flex min-h-0 bg-white dark:bg-slate-950 overflow-hidden">
      {/* Main Time Grid Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Sticky Column Header + All-Day Band */}
        <div className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 z-20">
          {/* Day Headers */}
          <div className="flex">
            <div className="w-16 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 flex items-end justify-end pr-2.5 pb-2">
              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                {Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop()?.replace('_', ' ').slice(0, 8)}
              </span>
            </div>

            <div
              className={`flex-1 grid ${mode === 'week' ? 'grid-cols-7' : 'grid-cols-1'}`}
            >
              {days.map((day) => {
                const key = toDateKey(day);
                const isToday = isSameDay(day, today);
                const weekdayShort = day.toLocaleDateString('en-US', {
                  weekday: mode === 'day' ? 'long' : 'short',
                });

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectDate(day)}
                    className={`py-2.5 px-2.5 border-r last:border-r-0 border-slate-200/70 dark:border-slate-800/80 flex ${
                      mode === 'day'
                        ? 'flex-row items-center gap-2.5'
                        : 'flex-col items-center gap-0.5'
                    } hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600`}
                  >
                    <span
                      className={`text-xs font-medium ${
                        isToday
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {weekdayShort}
                    </span>
                    <span
                      className={`font-display text-base sm:text-lg font-semibold tabular-nums leading-none h-8 w-8 inline-flex items-center justify-center rounded-lg ${
                        isToday
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {day.getDate()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* All-Day Events Strip */}
          {hasAnyAllDay && (
            <div className="flex border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
              <div className="w-16 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 px-2 py-1.5 flex items-center justify-end">
                <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap">
                  All day
                </span>
              </div>
              <div
                className={`flex-1 grid ${mode === 'week' ? 'grid-cols-7' : 'grid-cols-1'}`}
              >
                {days.map((day) => {
                  const key = toDateKey(day);
                  const list = allDayByDate.get(key) ?? [];
                  return (
                    <div
                      key={key}
                      className="p-1 border-r last:border-r-0 border-slate-200/70 dark:border-slate-800/80 space-y-1 min-h-[28px]"
                    >
                      {list.map((ev) => {
                        const cal = calendarMap.get(ev.calendarId);
                        const style = CATEGORY_COLOR_MAP[cal?.color ?? 'blue'];
                        return (
                          <button
                            key={ev.instanceId}
                            type="button"
                            onClick={() => onEventClick(ev)}
                            className={`w-full text-left px-2 py-0.5 rounded-[5px] border text-[11px] font-medium truncate transition-colors ${style.surface} ${style.surfaceHover} ${style.border} ${style.text}`}
                          >
                            {ev.title}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Scrollable 24-Hour Time Body */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto relative select-none"
        >
          <div
            data-time-grid-body="true"
            className="flex relative"
            style={{ height: `${24 * HOUR_HEIGHT}px` }}
          >
            {/* Left Time Axis */}
            <div className="w-16 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 relative bg-white dark:bg-slate-950">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="absolute right-2.5 -translate-y-1/2 font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500 pointer-events-none"
                  style={{ top: `${hour * HOUR_HEIGHT}px` }}
                >
                  {hour === 0 ? '' : formatHourAxis(hour, use24Hour)}
                </div>
              ))}
            </div>

            {/* Day Columns */}
            <div
              className={`flex-1 grid relative ${mode === 'week' ? 'grid-cols-7' : 'grid-cols-1'}`}
            >
              {/* Horizontal Hour Hairlines */}
              <div className="absolute inset-0 pointer-events-none">
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="border-b border-slate-200/70 dark:border-slate-800/80"
                    style={{ height: `${HOUR_HEIGHT}px` }}
                  >
                    <div className="h-1/2 border-b border-dashed border-slate-100 dark:border-slate-900/90" />
                  </div>
                ))}
              </div>

              {days.map((day) => {
                const dateKey = toDateKey(day);
                const isToday = isSameDay(day, today);
                const positioned = positionedByDate.get(dateKey) ?? [];

                const handleColumnPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
                  if (e.button !== 0) return;
                  if ((e.target as HTMLElement).closest('[data-event-card="true"]')) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const startMins = snapMinutes(((e.clientY - rect.top) / HOUR_HEIGHT) * 60);
                  setCreatingSlot({
                    dateKey,
                    anchorMinutes: startMins,
                    currentMinutes: Math.min(1440, startMins + 30),
                  });
                };

                const showCreatePreview = creatingSlot && creatingSlot.dateKey === dateKey;
                const previewStart = showCreatePreview
                  ? Math.min(creatingSlot.anchorMinutes, creatingSlot.currentMinutes)
                  : 0;
                const previewEnd = showCreatePreview
                  ? Math.max(
                      previewStart + 15,
                      Math.max(creatingSlot.anchorMinutes, creatingSlot.currentMinutes)
                    )
                  : 0;

                return (
                  <div
                    key={dateKey}
                    onPointerDown={handleColumnPointerDown}
                    onDragOver={(e) => {
                      e.preventDefault();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const mins = snapMinutes(((e.clientY - rect.top) / HOUR_HEIGHT) * 60);
                      setDragHoverSlot({ dateKey, minutes: mins });
                    }}
                    onDragLeave={() => {
                      setDragHoverSlot((prev) => (prev?.dateKey === dateKey ? null : prev));
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const eventId = e.dataTransfer.getData('text/daybook-event-id');
                      const rect = e.currentTarget.getBoundingClientRect();
                      const mins = snapMinutes(((e.clientY - rect.top) / HOUR_HEIGHT) * 60);
                      setDragHoverSlot(null);
                      if (eventId) {
                        onMoveEventTime(eventId, dateKey, Math.min(1410, mins));
                      }
                    }}
                    className={`relative border-r last:border-r-0 border-slate-200/75 dark:border-slate-800/80 cursor-crosshair ${
                      isToday ? 'bg-blue-50/20 dark:bg-blue-950/10' : ''
                    }`}
                  >
                    {/* Drop Target Ghost Indicator */}
                    {dragHoverSlot && dragHoverSlot.dateKey === dateKey && (
                      <div
                        className="absolute left-1 right-1 h-12 rounded-md border border-dashed border-blue-500 bg-blue-500/10 pointer-events-none z-10 flex items-center px-2"
                        style={{ top: `${dragHoverSlot.minutes}px` }}
                      >
                        <span className="font-mono text-[10px] font-medium text-blue-700 dark:text-blue-300 tabular-nums">
                          Move to {formatMinutes(dragHoverSlot.minutes, use24Hour)}
                        </span>
                      </div>
                    )}

                    {/* Drag-to-Create Preview Block */}
                    {showCreatePreview && (
                      <div
                        className="absolute left-1 right-1 rounded-md bg-blue-600/15 dark:bg-blue-500/25 border border-blue-500/70 pointer-events-none z-20 px-2 py-1"
                        style={{
                          top: `${previewStart}px`,
                          height: `${Math.max(20, previewEnd - previewStart)}px`,
                        }}
                      >
                        <p className="text-[11px] font-medium text-blue-800 dark:text-blue-200 truncate">
                          New event
                        </p>
                        <p className="font-mono text-[10px] text-blue-700/80 dark:text-blue-300/80 tabular-nums">
                          {formatMinutes(previewStart, use24Hour)} –{' '}
                          {formatMinutes(previewEnd, use24Hour)}
                        </p>
                      </div>
                    )}

                    {/* Timed Events */}
                    {positioned.map(({ event, column, totalColumns }) => {
                      const cal = calendarMap.get(event.calendarId);
                      const style = CATEGORY_COLOR_MAP[cal?.color ?? 'blue'];
                      const isResizingThis =
                        resizing &&
                        resizing.baseEventId === event.baseEventId &&
                        resizing.dateKey === dateKey;

                      const effectiveEnd = isResizingThis
                        ? resizing.previewEndMinutes
                        : event.endMinutes;
                      const duration = Math.max(22, effectiveEnd - event.startMinutes);
                      const widthPct = 100 / totalColumns;
                      const leftPct = column * widthPct;
                      const isCompact = duration < 42;

                      return (
                        <div
                          key={event.instanceId}
                          data-event-card="true"
                          draggable={!event.isRecurringInstance}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/daybook-event-id', event.baseEventId);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEventClick(event);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onEventClick(event);
                            }
                          }}
                          style={{
                            top: `${event.startMinutes}px`,
                            height: `${duration}px`,
                            left: `calc(${leftPct}% + 3px)`,
                            width: `calc(${widthPct}% - 6px)`,
                          }}
                          className={`group absolute rounded-md border px-2 py-1 overflow-hidden cursor-pointer transition-colors z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${style.surface} ${style.surfaceHover} ${style.border} ${style.text}`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <p
                              className={`text-xs font-medium leading-tight truncate ${
                                isCompact ? 'text-[11px]' : ''
                              }`}
                            >
                              {event.title}
                            </p>
                            {event.recurrence !== 'none' && !isCompact && (
                              <Repeat className="h-3 w-3 shrink-0 opacity-60 mt-0.5" />
                            )}
                          </div>

                          {!isCompact && (
                            <p
                              className={`font-mono text-[10px] tabular-nums mt-0.5 truncate ${style.subtext}`}
                            >
                              {formatMinutes(event.startMinutes, use24Hour)} –{' '}
                              {formatMinutes(effectiveEnd, use24Hour)}
                            </p>
                          )}

                          {duration >= 68 && event.location && (
                            <p
                              className={`text-[11px] mt-1 inline-flex items-center gap-1 truncate max-w-full ${style.subtext}`}
                            >
                              <MapPin className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{event.location}</span>
                            </p>
                          )}

                          {/* Bottom Resize Handle */}
                          {!event.isRecurringInstance && (
                            <div
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                setResizing({
                                  baseEventId: event.baseEventId,
                                  dateKey,
                                  startMinutes: event.startMinutes,
                                  previewEndMinutes: event.endMinutes,
                                });
                              }}
                              title="Drag to adjust duration"
                              className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <span className="w-6 h-0.5 rounded-full bg-current opacity-40" />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Live Current Time Line */}
                    {isToday && (
                      <div
                        className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                        style={{ top: `${nowMinutes}px` }}
                      >
                        <span className="h-2 w-2 -ml-1 rounded-full bg-rose-600 dark:bg-rose-500 shrink-0" />
                        <div className="flex-1 h-[1.5px] bg-rose-600 dark:bg-rose-500" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Day View Companion Summary Rail (Desktop xl+) */}
      {mode === 'day' && activeDayStats && (
        <aside className="hidden xl:flex w-80 shrink-0 flex-col border-l border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-5 space-y-6 overflow-y-auto">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Day Overview
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {anchorDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Events</p>
                <p className="font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {activeDayStats.totalEvents}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Scheduled</p>
                <p className="font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                  {activeDayStats.totalBusyMinutes === 0
                    ? '0h'
                    : formatDuration(0, activeDayStats.totalBusyMinutes)}
                </p>
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

          {/* Quick Add Event Inline */}
          <div>
            <h3 className="font-display text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2.5">
              Quick Schedule
            </h3>
            <form onSubmit={handleQuickAddSubmit} className="space-y-2">
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Add event title..."
                className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
              <div className="flex items-center gap-2">
                <select
                  value={quickStart}
                  onChange={(e) => setQuickStart(Number(e.target.value))}
                  aria-label="Start time"
                  className="flex-1 h-8 px-2 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  {Array.from({ length: 32 }, (_, idx) => (idx + 12) * 30).map((mins) => (
                    <option key={mins} value={mins}>
                      {formatMinutes(mins, use24Hour)}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="h-8 px-3 inline-flex items-center gap-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </form>
          </div>

          <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

          {/* Open Focus Windows */}
          <div>
            <h3 className="font-display text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
              Open Windows (8 AM – 6 PM)
            </h3>
            {activeDayStats.freeBlocks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No open 30+ minute blocks between 8 AM and 6 PM.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {activeDayStats.freeBlocks.map((block, idx) => (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => onCreateSlot(activeDayKey, block.start, Math.min(block.end, block.start + 60))}
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 transition-colors flex items-center justify-between text-left"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {formatMinutes(block.start, use24Hour)} – {formatMinutes(block.end, use24Hour)}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                        {formatDuration(block.start, block.end)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
