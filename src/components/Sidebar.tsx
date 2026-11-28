import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Keyboard,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CalendarCategory,
  CalendarView,
  CATEGORY_COLOR_MAP,
  CategoryColorKey,
  EventInstance,
} from '../types/calendar';
import {
  addMonths,
  formatMinutes,
  getMonthGridDays,
  isSameDay,
  MONTHS,
  toDateKey,
  WEEKDAYS_SHORT_MON,
  WEEKDAYS_SHORT_SUN,
} from '../utils/dateUtils';

interface SidebarProps {
  open: boolean;
  onCloseMobile: () => void;
  anchorDate: Date;
  today: Date;
  weekStartsOnMonday: boolean;
  onToggleWeekStart: () => void;
  use24Hour: boolean;
  onToggle24Hour: () => void;
  view: CalendarView;
  onViewChange: (v: CalendarView) => void;
  onSelectDate: (date: Date) => void;
  calendars: CalendarCategory[];
  onToggleCalendar: (id: string) => void;
  onAddCalendar: (name: string, color: CategoryColorKey) => void;
  onDeleteCalendar: (id: string) => void;
  eventDateSet: Set<string>;
  selectedDayEvents: EventInstance[];
  onEventClick: (event: EventInstance) => void;
  onExportICS: () => void;
  onImportICS: (file: File) => void;
  onOpenShortcuts: () => void;
}

const COLOR_OPTIONS: CategoryColorKey[] = [
  'blue',
  'violet',
  'emerald',
  'teal',
  'amber',
  'rose',
  'slate',
];

export function Sidebar({
  open,
  onCloseMobile,
  anchorDate,
  today,
  weekStartsOnMonday,
  onToggleWeekStart,
  use24Hour,
  onToggle24Hour,
  view,
  onViewChange,
  onSelectDate,
  calendars,
  onToggleCalendar,
  onAddCalendar,
  onDeleteCalendar,
  eventDateSet,
  selectedDayEvents,
  onEventClick,
  onExportICS,
  onImportICS,
  onOpenShortcuts,
}: SidebarProps) {
  const [miniMonth, setMiniMonth] = useState(
    () => new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1)
  );
  const [addingCalendar, setAddingCalendar] = useState(false);
  const [newCalName, setNewCalName] = useState('');
  const [newCalColor, setNewCalColor] = useState<CategoryColorKey>('teal');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMiniMonth(new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1));
  }, [anchorDate]);

  const miniDays = useMemo(
    () => getMonthGridDays(miniMonth.getFullYear(), miniMonth.getMonth(), weekStartsOnMonday),
    [miniMonth, weekStartsOnMonday]
  );

  const weekdayLabels = weekStartsOnMonday ? WEEKDAYS_SHORT_MON : WEEKDAYS_SHORT_SUN;
  const calendarMap = useMemo(() => new Map(calendars.map((c) => [c.id, c])), [calendars]);

  const handleCreateCalendar = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCalName.trim();
    if (!trimmed) return;
    onAddCalendar(trimmed, newCalColor);
    setNewCalName('');
    setAddingCalendar(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportICS(file);
      e.target.value = '';
    }
  };

  const selectedDateLabel = isSameDay(anchorDate, today)
    ? 'Today'
    : anchorDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const sidebarContent = (
    <aside className="w-[268px] h-full flex flex-col bg-slate-50/70 dark:bg-slate-900/60 border-r border-slate-200 dark:border-slate-800 select-none">
      {/* Mobile View Switcher (visible < md) */}
      <div className="md:hidden px-4 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Daybook
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1 p-1 bg-slate-200/60 dark:bg-slate-800 rounded-lg">
          {(['month', 'week', 'day', 'agenda'] as CalendarView[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                onViewChange(v);
                onCloseMobile();
              }}
              className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                view === v
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Mini Month Calendar */}
        <section aria-label="Mini calendar">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
              {MONTHS[miniMonth.getMonth()]} {miniMonth.getFullYear()}
            </span>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setMiniMonth((m) => addMonths(m, -1))}
                aria-label="Previous month"
                className="h-6 w-6 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMiniMonth((m) => addMonths(m, 1))}
                aria-label="Next month"
                className="h-6 w-6 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center mb-1">
            {weekdayLabels.map((label, idx) => (
              <span
                key={idx}
                className="text-[11px] font-medium text-slate-400 dark:text-slate-500 py-1"
              >
                {label}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-0.5 text-center">
            {miniDays.map((day) => {
              const key = toDateKey(day);
              const isCurrentMonth = day.getMonth() === miniMonth.getMonth();
              const isToday = isSameDay(day, today);
              const isSelected = isSameDay(day, anchorDate);
              const hasEvent = eventDateSet.has(key);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onSelectDate(day);
                    onCloseMobile();
                  }}
                  className={`relative h-7 w-7 mx-auto inline-flex flex-col items-center justify-center rounded-md text-[11px] font-mono tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    isToday
                      ? 'bg-blue-600 text-white font-semibold hover:bg-blue-700'
                      : isSelected
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold'
                      : isCurrentMonth
                      ? 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/80'
                      : 'text-slate-400 dark:text-slate-600 hover:bg-slate-200/40 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span>{day.getDate()}</span>
                  {hasEvent && !isToday && (
                    <span
                      className="absolute bottom-0.5 h-0.5 w-2 rounded-full bg-blue-500/70 dark:bg-blue-400/70"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

        {/* My Calendars */}
        <section aria-label="Calendars">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-xs font-semibold text-slate-800 dark:text-slate-200">
              Calendars
            </h2>
            <button
              type="button"
              onClick={() => setAddingCalendar((v) => !v)}
              aria-label="Add calendar"
              className="h-6 w-6 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {addingCalendar && (
            <form
              onSubmit={handleCreateCalendar}
              className="mb-3 p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <input
                type="text"
                value={newCalName}
                onChange={(e) => setNewCalName(e.target.value)}
                placeholder="Calendar name"
                autoFocus
                className="w-full h-7 px-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {COLOR_OPTIONS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewCalColor(color)}
                      aria-label={CATEGORY_COLOR_MAP[color].label}
                      className={`h-4 w-4 rounded-xs transition-transform ${
                        CATEGORY_COLOR_MAP[color].swatch
                      } ${
                        newCalColor === color
                          ? 'ring-2 ring-offset-1 ring-slate-900 dark:ring-white dark:ring-offset-slate-950 scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAddingCalendar(false)}
                    className="px-2 py-1 text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2 py-1 text-[11px] font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                  >
                    Add
                  </button>
                </div>
              </div>
            </form>
          )}

          <ul className="space-y-0.5">
            {calendars.map((cal) => {
              const style = CATEGORY_COLOR_MAP[cal.color];
              const canDelete = calendars.length > 1 && !['work', 'personal'].includes(cal.id);
              return (
                <li
                  key={cal.id}
                  className="group flex items-center justify-between rounded-md hover:bg-slate-200/50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleCalendar(cal.id)}
                    className="flex-1 flex items-center gap-2.5 px-1.5 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-[4px] inline-flex items-center justify-center shrink-0 transition-colors ${
                        cal.visible
                          ? `${style.swatch} text-white`
                          : 'border border-slate-300 dark:border-slate-600 bg-transparent'
                      }`}
                    >
                      {cal.visible && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <span
                      className={`text-xs truncate ${
                        cal.visible
                          ? 'text-slate-800 dark:text-slate-200 font-medium'
                          : 'text-slate-400 dark:text-slate-500 line-through'
                      }`}
                    >
                      {cal.name}
                    </span>
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteCalendar(cal.id)}
                      aria-label={`Remove ${cal.name} calendar`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 h-6 w-6 mr-1 inline-flex items-center justify-center rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-opacity"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <div className="h-px bg-slate-200/80 dark:bg-slate-800" />

        {/* Selected Day Agenda Summary */}
        <section aria-label="Selected day schedule">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-xs font-semibold text-slate-800 dark:text-slate-200">
              {selectedDateLabel}
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
              {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          {selectedDayEvents.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 py-1.5">
              No events scheduled.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {selectedDayEvents.slice(0, 5).map((ev) => {
                const cal = calendarMap.get(ev.calendarId);
                const style = CATEGORY_COLOR_MAP[cal?.color ?? 'blue'];
                return (
                  <li key={ev.instanceId}>
                    <button
                      type="button"
                      onClick={() => onEventClick(ev)}
                      className="w-full text-left px-2 py-1.5 rounded-md hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors flex items-start gap-2"
                    >
                      <span
                        className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${style.swatch}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {ev.title}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {ev.allDay
                            ? 'All day'
                            : `${formatMinutes(ev.startMinutes, use24Hour)} – ${formatMinutes(ev.endMinutes, use24Hour)}`}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
              {selectedDayEvents.length > 5 && (
                <li className="px-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  +{selectedDayEvents.length - 5} more
                </li>
              )}
            </ul>
          )}
        </section>
      </div>

      {/* Quiet Preferences & Utilities Footer */}
      <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={onToggleWeekStart}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
          >
            Week: {weekStartsOnMonday ? 'Mon–Sun' : 'Sun–Sat'}
          </button>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <button
            type="button"
            onClick={onToggle24Hour}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap font-mono tabular-nums"
          >
            {use24Hour ? '24h clock' : '12h clock'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-1 pt-0.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
          >
            <Upload className="h-3 w-3" />
            Import .ics
          </button>
          <button
            type="button"
            onClick={onExportICS}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
          >
            <Download className="h-3 w-3" />
            Export .ics
          </button>
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="h-6 w-6 inline-flex items-center justify-center rounded text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Collapsible Rail */}
      <div
        className={`hidden lg:block h-full shrink-0 transition-[width] duration-200 ease-out overflow-hidden ${
          open ? 'w-[268px]' : 'w-0'
        }`}
      >
        {sidebarContent}
      </div>

      {/* Mobile / Tablet Drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
