export type CalendarView = 'month' | 'week' | 'day' | 'agenda';

export type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export type CategoryColorKey = 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'teal' | 'slate';

export interface CalendarCategory {
  id: string;
  name: string;
  color: CategoryColorKey;
  visible: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  /** Local date string YYYY-MM-DD */
  date: string;
  /** Optional end date YYYY-MM-DD for multi-day all-day events (defaults to date) */
  endDate?: string;
  /** Minutes from midnight (0 - 1439) for timed events */
  startMinutes: number;
  /** Minutes from midnight (1 - 1440) for timed events */
  endMinutes: number;
  allDay: boolean;
  calendarId: string;
  location?: string;
  description?: string;
  attendees?: string[];
  recurrence: RecurrenceFrequency;
  /** Optional YYYY-MM-DD end date for recurrence */
  recurrenceUntil?: string;
}

export interface EventInstance extends CalendarEvent {
  /** Unique key per expanded occurrence */
  instanceId: string;
  /** The base event ID */
  baseEventId: string;
  /** Date YYYY-MM-DD of this specific occurrence */
  occurrenceDate: string;
  isRecurringInstance: boolean;
}

export interface PositionedEvent {
  event: EventInstance;
  column: number;
  totalColumns: number;
}

export interface CategoryColorStyle {
  label: string;
  swatch: string;
  surface: string;
  surfaceHover: string;
  border: string;
  text: string;
  subtext: string;
  dot: string;
}

export const CATEGORY_COLOR_MAP: Record<CategoryColorKey, CategoryColorStyle> = {
  blue: {
    label: 'Cobalt',
    swatch: 'bg-blue-600 dark:bg-blue-500',
    surface: 'bg-blue-50/90 dark:bg-blue-950/60',
    surfaceHover: 'hover:bg-blue-100/90 dark:hover:bg-blue-900/70',
    border: 'border-blue-200/90 dark:border-blue-800/80',
    text: 'text-blue-950 dark:text-blue-100',
    subtext: 'text-blue-700/80 dark:text-blue-300/80',
    dot: 'bg-blue-600 dark:bg-blue-400',
  },
  emerald: {
    label: 'Emerald',
    swatch: 'bg-emerald-600 dark:bg-emerald-500',
    surface: 'bg-emerald-50/90 dark:bg-emerald-950/60',
    surfaceHover: 'hover:bg-emerald-100/90 dark:hover:bg-emerald-900/70',
    border: 'border-emerald-200/90 dark:border-emerald-800/80',
    text: 'text-emerald-950 dark:text-emerald-100',
    subtext: 'text-emerald-700/80 dark:text-emerald-300/80',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
  },
  amber: {
    label: 'Amber',
    swatch: 'bg-amber-600 dark:bg-amber-500',
    surface: 'bg-amber-50/90 dark:bg-amber-950/60',
    surfaceHover: 'hover:bg-amber-100/90 dark:hover:bg-amber-900/70',
    border: 'border-amber-200/90 dark:border-amber-800/80',
    text: 'text-amber-950 dark:text-amber-100',
    subtext: 'text-amber-800/80 dark:text-amber-300/80',
    dot: 'bg-amber-600 dark:bg-amber-400',
  },
  violet: {
    label: 'Indigo',
    swatch: 'bg-indigo-600 dark:bg-indigo-500',
    surface: 'bg-indigo-50/90 dark:bg-indigo-950/60',
    surfaceHover: 'hover:bg-indigo-100/90 dark:hover:bg-indigo-900/70',
    border: 'border-indigo-200/90 dark:border-indigo-800/80',
    text: 'text-indigo-950 dark:text-indigo-100',
    subtext: 'text-indigo-700/80 dark:text-indigo-300/80',
    dot: 'bg-indigo-600 dark:bg-indigo-400',
  },
  rose: {
    label: 'Crimson',
    swatch: 'bg-rose-600 dark:bg-rose-500',
    surface: 'bg-rose-50/90 dark:bg-rose-950/60',
    surfaceHover: 'hover:bg-rose-100/90 dark:hover:bg-rose-900/70',
    border: 'border-rose-200/90 dark:border-rose-800/80',
    text: 'text-rose-950 dark:text-rose-100',
    subtext: 'text-rose-700/80 dark:text-rose-300/80',
    dot: 'bg-rose-600 dark:bg-rose-400',
  },
  teal: {
    label: 'Teal',
    swatch: 'bg-teal-600 dark:bg-teal-500',
    surface: 'bg-teal-50/90 dark:bg-teal-950/60',
    surfaceHover: 'hover:bg-teal-100/90 dark:hover:bg-teal-900/70',
    border: 'border-teal-200/90 dark:border-teal-800/80',
    text: 'text-teal-950 dark:text-teal-100',
    subtext: 'text-teal-700/80 dark:text-teal-300/80',
    dot: 'bg-teal-600 dark:bg-teal-400',
  },
  slate: {
    label: 'Slate',
    swatch: 'bg-slate-600 dark:bg-slate-400',
    surface: 'bg-slate-100/90 dark:bg-slate-800/80',
    surfaceHover: 'hover:bg-slate-200/80 dark:hover:bg-slate-700/80',
    border: 'border-slate-300/80 dark:border-slate-700',
    text: 'text-slate-900 dark:text-slate-100',
    subtext: 'text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-600 dark:bg-slate-400',
  },
};

export const RECURRENCE_LABELS: Record<RecurrenceFrequency, string> = {
  none: 'Does not repeat',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};
