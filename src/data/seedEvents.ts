import { CalendarCategory, CalendarEvent } from '../types/calendar';
import { addDays, startOfWeek, toDateKey } from '../utils/dateUtils';

export const DEFAULT_CALENDARS: CalendarCategory[] = [
  { id: 'work', name: 'Work', color: 'blue', visible: true },
  { id: 'focus', name: 'Deep Focus', color: 'violet', visible: true },
  { id: 'personal', name: 'Personal', color: 'emerald', visible: true },
  { id: 'health', name: 'Health', color: 'teal', visible: true },
  { id: 'family', name: 'Family', color: 'amber', visible: true },
];

/**
 * Generates grounded, realistic starter events anchored to the current week
 * so the calendar feels immediately useful on first load.
 */
export function createSeedEvents(anchorToday: Date = new Date()): CalendarEvent[] {
  const weekStart = startOfWeek(anchorToday, false); // Sunday
  const todayKey = toDateKey(anchorToday);
  const day = (offsetFromSunday: number) => toDateKey(addDays(weekStart, offsetFromSunday));

  return [
    {
      id: 'seed-1',
      title: 'Product Architecture Review',
      date: day(1), // Monday
      startMinutes: 9 * 60 + 30,
      endMinutes: 10 * 60 + 30,
      allDay: false,
      calendarId: 'work',
      location: 'Room 4B · North Wing',
      description: 'Walk through Q4 milestone sequencing, API latency budgets, and design system rollout.',
      attendees: ['Maya Chen', 'David Park', 'Elena Rostova'],
      recurrence: 'weekly',
    },
    {
      id: 'seed-2',
      title: 'Deep Work: Core Spec Drafting',
      date: day(1),
      startMinutes: 13 * 60,
      endMinutes: 15 * 60,
      allDay: false,
      calendarId: 'focus',
      description: 'Heads-down writing block. Notifications muted.',
      recurrence: 'none',
    },
    {
      id: 'seed-3',
      title: 'Morning Run — Waterfront Loop',
      date: day(2), // Tuesday
      startMinutes: 7 * 60,
      endMinutes: 7 * 60 + 50,
      allDay: false,
      calendarId: 'health',
      location: 'Embarcadero Trail',
      description: '5km easy pace tempo.',
      recurrence: 'weekly',
    },
    {
      id: 'seed-4',
      title: 'Design Critique & Prototype QA',
      date: day(2),
      startMinutes: 11 * 60,
      endMinutes: 12 * 60,
      allDay: false,
      calendarId: 'work',
      location: 'Studio Meet',
      description: 'Review navigation polish, mobile drawer interactions, and accessibility contrast audit.',
      attendees: ['Sora Takahashi', 'Liam Brooks'],
      recurrence: 'none',
    },
    {
      id: 'seed-5',
      title: 'Dentist Checkup',
      date: day(3), // Wednesday
      startMinutes: 16 * 60,
      endMinutes: 17 * 60,
      allDay: false,
      calendarId: 'personal',
      location: '420 Sutter St, Suite 800',
      description: 'Routine 6-month cleaning and exam.',
      recurrence: 'none',
    },
    {
      id: 'seed-6',
      title: 'Quarterly Planning Offsite',
      date: day(4), // Thursday
      endDate: day(5), // Friday
      startMinutes: 0,
      endMinutes: 1440,
      allDay: true,
      calendarId: 'work',
      location: 'Pier 27 Annex',
      description: 'Two-day roadmap alignment with engineering, product, and research leads.',
      recurrence: 'none',
    },
    {
      id: 'seed-7',
      title: '1:1 with Elena',
      date: day(4),
      startMinutes: 10 * 60,
      endMinutes: 10 * 60 + 45,
      allDay: false,
      calendarId: 'work',
      location: 'Coffee Bar',
      description: 'Career growth check-in and sprint feedback.',
      attendees: ['Elena Rostova'],
      recurrence: 'weekly',
    },
    {
      id: 'seed-8',
      title: 'Strength & Mobility Session',
      date: day(4),
      startMinutes: 17 * 60 + 30,
      endMinutes: 18 * 60 + 30,
      allDay: false,
      calendarId: 'health',
      location: 'Equinox Studio',
      recurrence: 'weekly',
    },
    {
      id: 'seed-9',
      title: 'Release Candidate Sign-Off',
      date: day(5), // Friday
      startMinutes: 14 * 60,
      endMinutes: 15 * 60,
      allDay: false,
      calendarId: 'work',
      location: 'Main Conference',
      description: 'Final QA checklist review and deployment window confirmation.',
      attendees: ['David Park', 'Maya Chen'],
      recurrence: 'none',
    },
    {
      id: 'seed-10',
      title: 'Farmers Market & Espresso',
      date: day(6), // Saturday
      startMinutes: 9 * 60,
      endMinutes: 10 * 60 + 30,
      allDay: false,
      calendarId: 'personal',
      location: 'Ferry Building Plaza',
      description: 'Pick up seasonal produce, sourdough loaf, and whole-bean roast.',
      recurrence: 'weekly',
    },
    {
      id: 'seed-11',
      title: 'Family Dinner',
      date: day(6),
      startMinutes: 18 * 60 + 30,
      endMinutes: 20 * 60 + 30,
      allDay: false,
      calendarId: 'family',
      location: 'Home',
      description: 'Homemade pasta night. Bring sparkling water and dessert.',
      recurrence: 'none',
    },
    {
      id: 'seed-12',
      title: 'Weekly Reset & Reading',
      date: day(0), // Sunday
      startMinutes: 10 * 60,
      endMinutes: 11 * 60 + 30,
      allDay: false,
      calendarId: 'focus',
      location: 'Study',
      description: 'Review upcoming calendar, clear inbox, and outline top three priorities for the week.',
      recurrence: 'weekly',
    },
    {
      id: 'seed-13',
      title: 'Afternoon Sync: Launch Readiness',
      date: todayKey,
      startMinutes: 14 * 60,
      endMinutes: 15 * 60,
      allDay: false,
      calendarId: 'work',
      location: 'Huddle 2',
      description: 'Confirm analytics instrumentation and release notes before rollout.',
      attendees: ['Liam Brooks'],
      recurrence: 'none',
    },
    {
      id: 'seed-14',
      title: 'Focus Block: Inbox & Follow-ups',
      date: todayKey,
      startMinutes: 14 * 60 + 30,
      endMinutes: 15 * 60 + 30,
      allDay: false,
      calendarId: 'focus',
      description: 'Clear pending design reviews and documentation comments.',
      recurrence: 'none',
    },
    {
      id: 'seed-15',
      title: 'Monthly Financial Review',
      date: toDateKey(addDays(anchorToday, 5)),
      startMinutes: 19 * 60,
      endMinutes: 20 * 60,
      allDay: false,
      calendarId: 'personal',
      description: 'Reconcile monthly budget, subscriptions, and savings transfers.',
      recurrence: 'monthly',
    },
  ];
}
