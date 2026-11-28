import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CalendarCategory,
  CalendarEvent,
  CATEGORY_COLOR_MAP,
  RECURRENCE_LABELS,
  RecurrenceFrequency,
} from '../types/calendar';
import { minutesToTimeInput, timeInputToMinutes } from '../utils/dateUtils';

export interface EventDraft {
  id?: string;
  title: string;
  date: string;
  endDate?: string;
  startMinutes: number;
  endMinutes: number;
  allDay: boolean;
  calendarId: string;
  location: string;
  description: string;
  attendeesText: string;
  recurrence: RecurrenceFrequency;
  recurrenceUntil: string;
}

interface EventModalProps {
  draft: EventDraft;
  calendars: CalendarCategory[];
  onSave: (event: Omit<CalendarEvent, 'id'>, existingId?: string) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export function EventModal({
  draft,
  calendars,
  onSave,
  onDelete,
  onClose,
}: EventModalProps) {
  const [title, setTitle] = useState(draft.title);
  const [date, setDate] = useState(draft.date);
  const [endDate, setEndDate] = useState(draft.endDate || draft.date);
  const [allDay, setAllDay] = useState(draft.allDay);
  const [startTime, setStartTime] = useState(() => minutesToTimeInput(draft.startMinutes));
  const [endTime, setEndTime] = useState(() => minutesToTimeInput(Math.min(1439, draft.endMinutes)));
  const [calendarId, setCalendarId] = useState(draft.calendarId || calendars[0]?.id || 'work');
  const [location, setLocation] = useState(draft.location);
  const [description, setDescription] = useState(draft.description);
  const [attendeesText, setAttendeesText] = useState(draft.attendeesText);
  const [recurrence, setRecurrence] = useState<RecurrenceFrequency>(draft.recurrence);
  const [recurrenceUntil, setRecurrenceUntil] = useState(draft.recurrenceUntil);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleStartTimeChange = (newStart: string) => {
    const oldStartMins = timeInputToMinutes(startTime);
    const oldEndMins = timeInputToMinutes(endTime);
    const duration = Math.max(30, oldEndMins - oldStartMins);
    const nextStartMins = timeInputToMinutes(newStart);
    setStartTime(newStart);
    if (nextStartMins >= oldEndMins) {
      setEndTime(minutesToTimeInput(Math.min(1439, nextStartMins + duration)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter an event title.');
      return;
    }

    const startMins = allDay ? 0 : timeInputToMinutes(startTime);
    const endMins = allDay ? 1440 : timeInputToMinutes(endTime);

    if (!allDay && endMins <= startMins) {
      setError('End time must be later than start time.');
      return;
    }

    if (allDay && endDate && endDate < date) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    const attendees = attendeesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave(
      {
        title: trimmedTitle,
        date,
        endDate: allDay && endDate > date ? endDate : undefined,
        startMinutes: startMins,
        endMinutes: endMins,
        allDay,
        calendarId,
        location: location.trim() || undefined,
        description: description.trim() || undefined,
        attendees: attendees.length > 0 ? attendees : undefined,
        recurrence,
        recurrenceUntil: recurrence !== 'none' && recurrenceUntil ? recurrenceUntil : undefined,
      },
      draft.id
    );
  };

  const isEditing = Boolean(draft.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2
            id="event-modal-title"
            className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            {isEditing ? 'Edit Event' : 'New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="px-3 py-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg"
            >
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label
              htmlFor="ev-title"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Title
            </label>
            <input
              id="ev-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Meeting, focus block, or reminder"
              autoFocus
              className="w-full h-9 px-3 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Date & Time Row */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Date &amp; Time
              </span>
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allDay}
                  onChange={(e) => setAllDay(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                />
                All day
              </label>
            </div>

            {allDay ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Start date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      if (endDate < e.target.value) setEndDate(e.target.value);
                    }}
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    End date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={date}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    Start
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    End
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Calendar & Recurrence */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ev-calendar"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Calendar
              </label>
              <div className="relative flex items-center">
                <span
                  className={`absolute left-3 h-2.5 w-2.5 rounded-xs pointer-events-none ${
                    CATEGORY_COLOR_MAP[
                      calendars.find((c) => c.id === calendarId)?.color ?? 'blue'
                    ].swatch
                  }`}
                />
                <select
                  id="ev-calendar"
                  value={calendarId}
                  onChange={(e) => setCalendarId(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  {calendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="ev-recurrence"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Repeat
              </label>
              <select
                id="ev-recurrence"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrenceFrequency)}
                className="w-full h-9 px-2.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {(Object.keys(RECURRENCE_LABELS) as RecurrenceFrequency[]).map((key) => (
                  <option key={key} value={key}>
                    {RECURRENCE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {recurrence !== 'none' && (
            <div>
              <label
                htmlFor="ev-until"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Repeat until <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                id="ev-until"
                type="date"
                value={recurrenceUntil}
                min={date}
                onChange={(e) => setRecurrenceUntil(e.target.value)}
                className="w-full sm:w-1/2 h-9 px-2.5 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {/* Location */}
          <div>
            <label
              htmlFor="ev-location"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Location
            </label>
            <input
              id="ev-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Room, address, or meeting link"
              className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Attendees */}
          <div>
            <label
              htmlFor="ev-attendees"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Participants <span className="text-slate-400 font-normal">(comma separated)</span>
            </label>
            <input
              id="ev-attendees"
              type="text"
              value={attendeesText}
              onChange={(e) => setAttendeesText(e.target.value)}
              placeholder="Maya Chen, David Park"
              className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="ev-desc"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Notes
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Agenda items, preparation notes, or links..."
              className="w-full p-3 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 resize-none leading-relaxed"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              {isEditing && onDelete && draft.id && (
                <button
                  type="button"
                  onClick={() => onDelete(draft.id!)}
                  className="px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors whitespace-nowrap"
                >
                  Delete Event
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
              >
                {isEditing ? 'Save Changes' : 'Create Event'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
