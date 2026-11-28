import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  CalendarCategory,
  CalendarEvent,
  CalendarView,
  CATEGORY_COLOR_MAP,
} from '../types/calendar';
import {
  formatHeaderRange,
  formatMinutes,
  formatReadableDate,
} from '../utils/dateUtils';

interface TopBarProps {
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  anchorDate: Date;
  weekStartsOnMonday: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onNewEvent: () => void;
  onToggleSidebar: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  use24Hour: boolean;
  events: CalendarEvent[];
  calendars: CalendarCategory[];
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onSelectSearchResult: (event: CalendarEvent) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

const VIEW_TABS: { id: CalendarView; label: string }[] = [
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' },
  { id: 'agenda', label: 'Agenda' },
];

export function TopBar({
  view,
  onViewChange,
  anchorDate,
  weekStartsOnMonday,
  onPrev,
  onNext,
  onToday,
  onNewEvent,
  onToggleSidebar,
  darkMode,
  onToggleDarkMode,
  use24Hour,
  events,
  calendars,
  searchQuery,
  onSearchQueryChange,
  onSelectSearchResult,
  searchInputRef,
}: TopBarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const calendarMap = new Map(calendars.map((c) => [c.id, c]));

  const filteredResults = searchQuery.trim()
    ? events
        .filter((ev) => {
          const q = searchQuery.toLowerCase();
          return (
            ev.title.toLowerCase().includes(q) ||
            (ev.location && ev.location.toLowerCase().includes(q)) ||
            (ev.description && ev.description.toLowerCase().includes(q))
          );
        })
        .sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes)
        .slice(0, 8)
    : [];

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const rangeTitle = formatHeaderRange(view, anchorDate, weekStartsOnMonday);

  return (
    <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 sm:px-5 flex items-center justify-between gap-3 sm:gap-6 z-30">
      {/* Zone 1: Brand + Period Navigation */}
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Menu className="h-4 w-4" />
        </button>

        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 hidden sm:inline">
          Daybook
        </span>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block shrink-0" />

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToday}
            className="h-8 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            Today
          </button>

          <div className="flex items-center">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous period"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next period"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate tracking-tight">
          {rangeTitle}
        </h1>
      </div>

      {/* Zone 2: Segmented View Switcher */}
      <nav
        aria-label="Calendar view"
        className="hidden md:flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/70 dark:border-slate-800 shrink-0"
      >
        {VIEW_TABS.map((tab) => {
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onViewChange(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                active
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Search, Theme, Primary Action */}
      <div className="flex items-center gap-2 shrink-0">
        <div ref={searchContainerRef} className="relative">
          <div className="relative flex items-center">
            <Search className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                onSearchQueryChange(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search events..."
              aria-label="Search events"
              className="h-8 w-36 sm:w-48 lg:w-56 pl-8 pr-7 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:bg-white dark:focus:bg-slate-950 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchQueryChange('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-1.5 h-5 w-5 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg overflow-hidden z-50">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Search results</span>
                <span className="font-mono tabular-nums">{filteredResults.length} found</span>
              </div>
              {filteredResults.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No events matching &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                <ul className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredResults.map((ev) => {
                    const cal = calendarMap.get(ev.calendarId);
                    const style = CATEGORY_COLOR_MAP[cal?.color ?? 'blue'];
                    return (
                      <li key={ev.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSearchResult(ev);
                            setSearchOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors flex items-start gap-2.5"
                        >
                          <span
                            className={`mt-1.5 h-2 w-2 rounded-xs shrink-0 ${style.swatch}`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                              {ev.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
                              {formatReadableDate(ev.date)}
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              {ev.allDay
                                ? 'All day'
                                : `${formatMinutes(ev.startMinutes, use24Hour)} – ${formatMinutes(ev.endMinutes, use24Hour)}`}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onNewEvent}
          className="h-8 px-3 sm:px-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Event</span>
        </button>
      </div>
    </header>
  );
}
