import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  CalendarCategory,
  CalendarEvent,
  CalendarView,
  CategoryColorKey,
  EventInstance,
} from './types/calendar';
import {
  addDays,
  addMonths,
  expandEventsForRange,
  exportEventsToICS,
  fromDateKey,
  getMonthGridDays,
  getWeekDays,
  parseICSContent,
  toDateKey,
} from './utils/dateUtils';
import { createSeedEvents, DEFAULT_CALENDARS } from './data/seedEvents';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { MonthView } from './components/MonthView';
import { TimeGridView } from './components/TimeGridView';
import { AgendaView } from './components/AgendaView';
import { EventDraft, EventModal } from './components/EventModal';
import { EventDetailPopover } from './components/EventDetailPopover';
import { ShortcutsModal } from './components/ShortcutsModal';

const STORAGE_EVENTS_KEY = 'daybook_events_v1';
const STORAGE_CALENDARS_KEY = 'daybook_calendars_v1';
const STORAGE_PREFS_KEY = 'daybook_prefs_v1';

interface StoredPrefs {
  view: CalendarView;
  weekStartsOnMonday: boolean;
  use24Hour: boolean;
  darkMode: boolean;
}

interface ToastState {
  message: string;
  undoSnapshot?: CalendarEvent[];
}

function loadInitialEvents(): CalendarEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_EVENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to seed data
  }
  return createSeedEvents(new Date());
}

function loadInitialCalendars(): CalendarCategory[] {
  try {
    const raw = localStorage.getItem(STORAGE_CALENDARS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_CALENDARS;
}

function loadInitialPrefs(): StoredPrefs {
  const defaults: StoredPrefs = {
    view: 'week',
    weekStartsOnMonday: false,
    use24Hour: false,
    darkMode: false,
  };
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...defaults, ...parsed };
    }
  } catch {
    // ignore
  }
  return defaults;
}

export default function App() {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const initialPrefs = useMemo(() => loadInitialPrefs(), []);

  const [events, setEvents] = useState<CalendarEvent[]>(loadInitialEvents);
  const [calendars, setCalendars] = useState<CalendarCategory[]>(loadInitialCalendars);
  const [view, setView] = useState<CalendarView>(initialPrefs.view);
  const [weekStartsOnMonday, setWeekStartsOnMonday] = useState(initialPrefs.weekStartsOnMonday);
  const [use24Hour, setUse24Hour] = useState(initialPrefs.use24Hour);
  const [darkMode, setDarkMode] = useState(initialPrefs.darkMode);

  const [anchorDate, setAnchorDate] = useState<Date>(() => today);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedEvent, setSelectedEvent] = useState<EventInstance | null>(null);
  const [modalDraft, setModalDraft] = useState<EventDraft | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, undoSnapshot?: CalendarEvent[]) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undoSnapshot });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 5000);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(events));
    } catch {
      // ignore storage quota
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CALENDARS_KEY, JSON.stringify(calendars));
    } catch {
      // ignore
    }
  }, [calendars]);

  useEffect(() => {
    try {
      const prefs: StoredPrefs = { view, weekStartsOnMonday, use24Hour, darkMode };
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [view, weekStartsOnMonday, use24Hour, darkMode]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  // Visible calendar filter
  const visibleCalendarIds = useMemo(
    () => new Set(calendars.filter((c) => c.visible).map((c) => c.id)),
    [calendars]
  );

  const visibleBaseEvents = useMemo(
    () => events.filter((ev) => visibleCalendarIds.has(ev.calendarId)),
    [events, visibleCalendarIds]
  );

  // Compute active date range for event expansion (covers current view + mini calendar month)
  const { rangeStartKey, rangeEndKey } = useMemo(() => {
    if (view === 'month') {
      const grid = getMonthGridDays(
        anchorDate.getFullYear(),
        anchorDate.getMonth(),
        weekStartsOnMonday
      );
      return {
        rangeStartKey: toDateKey(grid[0]),
        rangeEndKey: toDateKey(grid[grid.length - 1]),
      };
    }
    if (view === 'week') {
      const week = getWeekDays(anchorDate, weekStartsOnMonday);
      // Expand full month around anchor so mini-calendar indicators are accurate too
      const monthGrid = getMonthGridDays(
        anchorDate.getFullYear(),
        anchorDate.getMonth(),
        weekStartsOnMonday
      );
      const start = week[0] < monthGrid[0] ? week[0] : monthGrid[0];
      const end = week[6] > monthGrid[monthGrid.length - 1] ? week[6] : monthGrid[monthGrid.length - 1];
      return { rangeStartKey: toDateKey(start), rangeEndKey: toDateKey(end) };
    }
    if (view === 'agenda') {
      const monthStart = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
      const start = anchorDate < monthStart ? anchorDate : monthStart;
      const end = addDays(anchorDate, 30);
      return { rangeStartKey: toDateKey(start), rangeEndKey: toDateKey(end) };
    }
    // day view
    const monthGrid = getMonthGridDays(
      anchorDate.getFullYear(),
      anchorDate.getMonth(),
      weekStartsOnMonday
    );
    return {
      rangeStartKey: toDateKey(monthGrid[0]),
      rangeEndKey: toDateKey(monthGrid[monthGrid.length - 1]),
    };
  }, [view, anchorDate, weekStartsOnMonday]);

  const expandedEvents = useMemo(
    () => expandEventsForRange(visibleBaseEvents, rangeStartKey, rangeEndKey),
    [visibleBaseEvents, rangeStartKey, rangeEndKey]
  );

  // Agenda view strictly shows anchorDate -> anchorDate + 29 days
  const agendaEvents = useMemo(() => {
    if (view !== 'agenda') return [];
    const startKey = toDateKey(anchorDate);
    const endKey = toDateKey(addDays(anchorDate, 29));
    return expandedEvents.filter(
      (ev) => ev.occurrenceDate >= startKey && ev.occurrenceDate <= endKey
    );
  }, [view, anchorDate, expandedEvents]);

  // Mini-calendar event indicator dates
  const eventDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const ev of expandedEvents) {
      set.add(ev.occurrenceDate);
    }
    return set;
  }, [expandedEvents]);

  const anchorDateKey = toDateKey(anchorDate);
  const selectedDayEvents = useMemo(
    () => expandedEvents.filter((ev) => ev.occurrenceDate === anchorDateKey),
    [expandedEvents, anchorDateKey]
  );

  // Navigation handlers
  const handlePrev = useCallback(() => {
    setAnchorDate((prev) => {
      if (view === 'month') return addMonths(prev, -1);
      if (view === 'week') return addDays(prev, -7);
      if (view === 'day') return addDays(prev, -1);
      return addDays(prev, -30);
    });
  }, [view]);

  const handleNext = useCallback(() => {
    setAnchorDate((prev) => {
      if (view === 'month') return addMonths(prev, 1);
      if (view === 'week') return addDays(prev, 7);
      if (view === 'day') return addDays(prev, 1);
      return addDays(prev, 30);
    });
  }, [view]);

  const handleToday = useCallback(() => {
    setAnchorDate(today);
  }, [today]);

  // Open new event draft
  const openCreateModal = useCallback(
    (dateKey?: string, startMinutes = 9 * 60, endMinutes = 10 * 60) => {
      const defaultCal = calendars.find((c) => c.visible)?.id ?? calendars[0]?.id ?? 'work';
      setSelectedEvent(null);
      setModalDraft({
        title: '',
        date: dateKey ?? toDateKey(anchorDate),
        endDate: dateKey ?? toDateKey(anchorDate),
        startMinutes,
        endMinutes,
        allDay: false,
        calendarId: defaultCal,
        location: '',
        description: '',
        attendeesText: '',
        recurrence: 'none',
        recurrenceUntil: '',
      });
    },
    [anchorDate, calendars]
  );

  const openEditModal = useCallback(
    (instance: EventInstance) => {
      const base = events.find((e) => e.id === instance.baseEventId) ?? instance;
      setSelectedEvent(null);
      setModalDraft({
        id: base.id,
        title: base.title,
        date: base.date,
        endDate: base.endDate ?? base.date,
        startMinutes: base.startMinutes,
        endMinutes: base.endMinutes,
        allDay: base.allDay,
        calendarId: base.calendarId,
        location: base.location ?? '',
        description: base.description ?? '',
        attendeesText: (base.attendees ?? []).join(', '),
        recurrence: base.recurrence,
        recurrenceUntil: base.recurrenceUntil ?? '',
      });
    },
    [events]
  );

  // Event CRUD handlers
  const handleSaveEvent = useCallback(
    (data: Omit<CalendarEvent, 'id'>, existingId?: string) => {
      if (existingId) {
        setEvents((prev) =>
          prev.map((ev) => (ev.id === existingId ? { ...data, id: existingId } : ev))
        );
        showToast('Event updated');
      } else {
        const created: CalendarEvent = {
          ...data,
          id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        };
        setEvents((prev) => [...prev, created]);
        showToast('Event scheduled');
      }
      setModalDraft(null);
    },
    [showToast]
  );

  const handleDeleteEvent = useCallback(
    (baseEventId: string) => {
      const snapshot = events;
      const target = events.find((e) => e.id === baseEventId);
      setEvents((prev) => prev.filter((e) => e.id !== baseEventId));
      setSelectedEvent(null);
      setModalDraft(null);
      showToast(target ? `Deleted "${target.title}"` : 'Event deleted', snapshot);
    },
    [events, showToast]
  );

  const handleDuplicateEvent = useCallback(
    (instance: EventInstance) => {
      const base = events.find((e) => e.id === instance.baseEventId);
      if (!base) return;
      const copy: CalendarEvent = {
        ...base,
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: `${base.title} (Copy)`,
        date: instance.occurrenceDate,
        recurrence: 'none',
        recurrenceUntil: undefined,
      };
      setEvents((prev) => [...prev, copy]);
      setSelectedEvent(null);
      showToast('Event duplicated');
    },
    [events, showToast]
  );

  const handleMoveEventDate = useCallback(
    (baseEventId: string, newDateKey: string) => {
      const snapshot = events;
      setEvents((prev) =>
        prev.map((ev) => {
          if (ev.id !== baseEventId) return ev;
          if (ev.date === newDateKey) return ev;
          if (ev.allDay && ev.endDate) {
            const diffDays = Math.round(
              (fromDateKey(ev.endDate).getTime() - fromDateKey(ev.date).getTime()) / 86400000
            );
            const nextEnd = toDateKey(addDays(fromDateKey(newDateKey), Math.max(0, diffDays)));
            return { ...ev, date: newDateKey, endDate: nextEnd };
          }
          return { ...ev, date: newDateKey };
        })
      );
      showToast('Event rescheduled', snapshot);
    },
    [events, showToast]
  );

  const handleMoveEventTime = useCallback(
    (baseEventId: string, newDateKey: string, newStartMinutes: number) => {
      const snapshot = events;
      setEvents((prev) =>
        prev.map((ev) => {
          if (ev.id !== baseEventId) return ev;
          const duration = Math.max(15, ev.endMinutes - ev.startMinutes);
          const clampedStart = Math.max(0, Math.min(1440 - duration, newStartMinutes));
          return {
            ...ev,
            date: newDateKey,
            startMinutes: clampedStart,
            endMinutes: clampedStart + duration,
          };
        })
      );
      showToast('Event moved', snapshot);
    },
    [events, showToast]
  );

  const handleResizeEvent = useCallback(
    (baseEventId: string, newEndMinutes: number) => {
      setEvents((prev) =>
        prev.map((ev) => {
          if (ev.id !== baseEventId) return ev;
          const safeEnd = Math.max(ev.startMinutes + 15, Math.min(1440, newEndMinutes));
          return { ...ev, endMinutes: safeEnd };
        })
      );
    },
    []
  );

  const handleQuickAddTitle = useCallback(
    (dateKey: string, title: string, startMinutes: number, endMinutes: number) => {
      const defaultCal = calendars.find((c) => c.visible)?.id ?? calendars[0]?.id ?? 'work';
      const created: CalendarEvent = {
        id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        date: dateKey,
        startMinutes,
        endMinutes,
        allDay: false,
        calendarId: defaultCal,
        recurrence: 'none',
      };
      setEvents((prev) => [...prev, created]);
      showToast(`Added "${title}"`);
    },
    [calendars, showToast]
  );

  // Calendar category actions
  const handleToggleCalendar = useCallback((id: string) => {
    setCalendars((prev) =>
      prev.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c))
    );
  }, []);

  const handleAddCalendar = useCallback(
    (name: string, color: CategoryColorKey) => {
      const id = `cal-${Date.now()}`;
      setCalendars((prev) => [...prev, { id, name, color, visible: true }]);
      showToast(`Calendar "${name}" created`);
    },
    [showToast]
  );

  const handleDeleteCalendar = useCallback(
    (id: string) => {
      const fallbackId = calendars.find((c) => c.id !== id)?.id ?? 'work';
      setCalendars((prev) => prev.filter((c) => c.id !== id));
      setEvents((prev) =>
        prev.map((ev) => (ev.calendarId === id ? { ...ev, calendarId: fallbackId } : ev))
      );
      showToast('Calendar removed');
    },
    [calendars, showToast]
  );

  // ICS Export & Import
  const handleExportICS = useCallback(() => {
    const icsText = exportEventsToICS(events);
    const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `daybook-calendar-${toDateKey(today)}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${events.length} events to .ics`);
  }, [events, today, showToast]);

  const handleImportICS = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const defaultCal = calendars[0]?.id ?? 'work';
        const imported = parseICSContent(text, defaultCal);
        if (imported.length === 0) {
          showToast('No valid events found in file');
          return;
        }
        setEvents((prev) => [...prev, ...imported]);
        showToast(`Imported ${imported.length} ${imported.length === 1 ? 'event' : 'events'}`);
      };
      reader.readAsText(file);
    },
    [calendars, showToast]
  );

  const handleSelectSearchResult = useCallback(
    (ev: CalendarEvent) => {
      setAnchorDate(fromDateKey(ev.date));
      // Ensure its calendar is visible
      setCalendars((prev) =>
        prev.map((c) => (c.id === ev.calendarId ? { ...c, visible: true } : c))
      );
      setSelectedEvent({
        ...ev,
        instanceId: `${ev.id}::${ev.date}`,
        baseEventId: ev.id,
        occurrenceDate: ev.date,
        isRecurringInstance: false,
      });
    },
    []
  );

  // Global keyboard shortcuts (disabled when typing in inputs/modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isInput || modalDraft || selectedEvent || shortcutsOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'c') {
        e.preventDefault();
        openCreateModal();
      } else if (key === 't') {
        e.preventDefault();
        handleToday();
      } else if (key === 'm') {
        e.preventDefault();
        setView('month');
      } else if (key === 'w') {
        e.preventDefault();
        setView('week');
      } else if (key === 'd') {
        e.preventDefault();
        setView('day');
      } else if (key === 'a') {
        e.preventDefault();
        setView('agenda');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    modalDraft,
    selectedEvent,
    shortcutsOpen,
    openCreateModal,
    handleToday,
    handlePrev,
    handleNext,
  ]);

  const selectedEventCalendar = selectedEvent
    ? calendars.find((c) => c.id === selectedEvent.calendarId)
    : undefined;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        view={view}
        onViewChange={setView}
        anchorDate={anchorDate}
        weekStartsOnMonday={weekStartsOnMonday}
        onPrev={handlePrev}
        onNext={handleNext}
        onToday={handleToday}
        onNewEvent={() => openCreateModal()}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        use24Hour={use24Hour}
        events={events}
        calendars={calendars}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSelectSearchResult={handleSelectSearchResult}
        searchInputRef={searchInputRef}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          open={sidebarOpen}
          onCloseMobile={() => {
            if (window.innerWidth < 1024) setSidebarOpen(false);
          }}
          anchorDate={anchorDate}
          today={today}
          weekStartsOnMonday={weekStartsOnMonday}
          onToggleWeekStart={() => setWeekStartsOnMonday((w) => !w)}
          use24Hour={use24Hour}
          onToggle24Hour={() => setUse24Hour((h) => !h)}
          view={view}
          onViewChange={setView}
          onSelectDate={(d) => setAnchorDate(d)}
          calendars={calendars}
          onToggleCalendar={handleToggleCalendar}
          onAddCalendar={handleAddCalendar}
          onDeleteCalendar={handleDeleteCalendar}
          eventDateSet={eventDateSet}
          selectedDayEvents={selectedDayEvents}
          onEventClick={setSelectedEvent}
          onExportICS={handleExportICS}
          onImportICS={handleImportICS}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-0">
          {view === 'month' && (
            <MonthView
              anchorDate={anchorDate}
              today={today}
              weekStartsOnMonday={weekStartsOnMonday}
              use24Hour={use24Hour}
              events={expandedEvents}
              calendars={calendars}
              onSelectDate={(d) => setAnchorDate(d)}
              onQuickCreate={(dateKey) => openCreateModal(dateKey)}
              onEventClick={setSelectedEvent}
              onMoveEventDate={handleMoveEventDate}
            />
          )}

          {(view === 'week' || view === 'day') && (
            <TimeGridView
              mode={view}
              anchorDate={anchorDate}
              today={today}
              weekStartsOnMonday={weekStartsOnMonday}
              use24Hour={use24Hour}
              events={expandedEvents}
              calendars={calendars}
              onSelectDate={(d) => {
                setAnchorDate(d);
                if (view === 'week') setView('day');
              }}
              onEventClick={setSelectedEvent}
              onCreateSlot={(dateKey, start, end) => openCreateModal(dateKey, start, end)}
              onMoveEventTime={handleMoveEventTime}
              onResizeEvent={handleResizeEvent}
              onQuickAddTitle={handleQuickAddTitle}
            />
          )}

          {view === 'agenda' && (
            <AgendaView
              today={today}
              use24Hour={use24Hour}
              events={agendaEvents}
              calendars={calendars}
              searchQuery={searchQuery}
              onEventClick={setSelectedEvent}
              onNewEvent={() => openCreateModal()}
            />
          )}
        </main>
      </div>

      {/* Event Detail Modal */}
      {selectedEvent && (
        <EventDetailPopover
          event={selectedEvent}
          calendar={selectedEventCalendar}
          use24Hour={use24Hour}
          onEdit={openEditModal}
          onDuplicate={handleDuplicateEvent}
          onDelete={handleDeleteEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}

      {/* Event Create / Edit Modal */}
      {modalDraft && (
        <EventModal
          draft={modalDraft}
          calendars={calendars}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={() => setModalDraft(null)}
        />
      )}

      {/* Keyboard Shortcuts Modal */}
      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}

      {/* Undo / Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-lg text-xs font-medium"
        >
          <span>{toast.message}</span>
          {toast.undoSnapshot && (
            <button
              type="button"
              onClick={() => {
                if (toast.undoSnapshot) {
                  setEvents(toast.undoSnapshot);
                }
                setToast(null);
              }}
              className="inline-flex items-center gap-1 text-blue-300 dark:text-blue-700 hover:underline font-semibold"
            >
              <RotateCcw className="h-3 w-3" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 dark:text-slate-500 hover:text-white dark:hover:text-slate-900"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
