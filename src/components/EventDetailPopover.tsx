import React, { useEffect } from 'react';
import {
  Calendar,
  Clock,
  Copy,
  MapPin,
  Pencil,
  Repeat,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  CalendarCategory,
  CATEGORY_COLOR_MAP,
  EventInstance,
  RECURRENCE_LABELS,
} from '../types/calendar';
import {
  formatDuration,
  formatMinutes,
  formatReadableDate,
} from '../utils/dateUtils';

interface EventDetailPopoverProps {
  event: EventInstance;
  calendar?: CalendarCategory;
  use24Hour: boolean;
  onEdit: (event: EventInstance) => void;
  onDuplicate: (event: EventInstance) => void;
  onDelete: (baseEventId: string) => void;
  onClose: () => void;
}

export function EventDetailPopover({
  event,
  calendar,
  use24Hour,
  onEdit,
  onDuplicate,
  onDelete,
  onClose,
}: EventDetailPopoverProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const style = CATEGORY_COLOR_MAP[calendar?.color ?? 'blue'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/35 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/90 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className={`h-2.5 w-2.5 rounded-xs shrink-0 ${style.swatch}`} />
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {calendar?.name ?? 'Calendar'}
            </span>
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onEdit(event)}
              aria-label="Edit event"
              title="Edit event"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(event)}
              aria-label="Duplicate event"
              title="Duplicate event"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(event.baseEventId)}
              aria-label="Delete event"
              title="Delete event"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <div className="w-px h-4 bg-slate-200 dark:bg-slate-800 mx-1" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Event Body */}
        <div className="p-5 space-y-4">
          <h2
            id="event-detail-title"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50 leading-snug"
          >
            {event.title}
          </h2>

          <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-start gap-3">
              <Calendar className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {formatReadableDate(event.occurrenceDate)}
                  {event.allDay && event.endDate && event.endDate !== event.date && (
                    <span> – {formatReadableDate(event.endDate)}</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-slate-400 shrink-0" />
              <p className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {event.allDay ? (
                  'All day'
                ) : (
                  <>
                    {formatMinutes(event.startMinutes, use24Hour)} –{' '}
                    {formatMinutes(event.endMinutes, use24Hour)}
                    <span className="text-slate-400 dark:text-slate-500 ml-2">
                      ({formatDuration(event.startMinutes, event.endMinutes)})
                    </span>
                  </>
                )}
              </p>
            </div>

            {event.recurrence !== 'none' && (
              <div className="flex items-center gap-3">
                <Repeat className="h-4 w-4 text-slate-400 shrink-0" />
                <p>
                  Repeats {RECURRENCE_LABELS[event.recurrence].toLowerCase()}
                  {event.recurrenceUntil && (
                    <span className="text-slate-400 dark:text-slate-500">
                      {' '}· until {event.recurrenceUntil}
                    </span>
                  )}
                </p>
              </div>
            )}

            {event.location && (
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <p className="text-slate-700 dark:text-slate-300">{event.location}</p>
              </div>
            )}

            {event.attendees && event.attendees.length > 0 && (
              <div className="flex items-start gap-3">
                <Users className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <p className="text-slate-700 dark:text-slate-300">
                  {event.attendees.join(', ')}
                </p>
              </div>
            )}
          </div>

          {event.description && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {event.description}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onEdit(event)}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            Edit Event
          </button>
        </div>
      </div>
    </div>
  );
}
