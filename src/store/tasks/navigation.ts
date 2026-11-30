import { startOfWeek, addWeeks, subWeeks, format, addDays, subDays, parseISO, addMonths, isSameDay } from 'date-fns';
import { useGeneralStore } from '../generalStore';
import type { NavigationSlice, SetTasks } from './types';

const ws = () => useGeneralStore.getState().weekStartsOn;
export const todayStr = () => format(new Date(), 'yyyy-MM-dd');

export const createNavigationSlice = (set: SetTasks): NavigationSlice => ({
  currentView: useGeneralStore.getState().defaultView,
  currentWeekStart: startOfWeek(new Date(), { weekStartsOn: ws() }),
  monthCursor: todayStr().slice(0, 7),
  today: todayStr(),
  selectedTaskId: null,
  timeboxDate: todayStr(),
  showBrainDump: true,
  showTimebox: true,

  setView: (view) => set((s) => ({
    currentView: view,
    timeboxDate: view === 'today' ? todayStr() : s.timeboxDate,
    // The month view opens on the month of the day in the timebox.
    monthCursor: view === 'month' ? s.timeboxDate.slice(0, 7) : s.monthCursor,
  })),

  navigateWeek: (direction) =>
    set((s) => ({
      currentWeekStart:
        direction === 'next'
          ? addWeeks(s.currentWeekStart, 1)
          : subWeeks(s.currentWeekStart, 1),
    })),

  navigateToToday: () =>
    set({ currentWeekStart: startOfWeek(new Date(), { weekStartsOn: ws() }) }),

  goToDate: (date) =>
    set({ currentWeekStart: startOfWeek(parseISO(date), { weekStartsOn: ws() }), timeboxDate: date, monthCursor: date.slice(0, 7) }),

  navigateMonth: (direction) =>
    set((s) => ({
      monthCursor: direction === 'today'
        ? todayStr().slice(0, 7)
        : format(addMonths(parseISO(`${s.monthCursor}-01`), direction === 'next' ? 1 : -1), 'yyyy-MM'),
    })),

  selectTask: (id) => set({ selectedTaskId: id }),

  navigateTimeboxDate: (direction) =>
    set((s) => {
      const cur = new Date(s.timeboxDate + 'T00:00:00');
      const next =
        direction === 'today' ? new Date()
        : direction === 'next' ? addDays(cur, 1)
        : subDays(cur, 1);
      return { timeboxDate: format(next, 'yyyy-MM-dd') };
    }),

  toggleBrainDump: () => set((s) => ({ showBrainDump: !s.showBrainDump })),
  toggleTimebox:   () => set((s) => ({ showTimebox:   !s.showTimebox   })),

  refreshDay: () => {
    const newToday = todayStr();
    set((s) => ({
      today: newToday,
      // only snap timeboxDate to today if it was already on today before
      timeboxDate: s.timeboxDate === s.today ? newToday : s.timeboxDate,
      // Snap the week to the current one only if it was showing the old today's week.
      currentWeekStart: isSameDay(s.currentWeekStart, startOfWeek(parseISO(s.today), { weekStartsOn: ws() }))
        ? startOfWeek(new Date(), { weekStartsOn: ws() })
        : s.currentWeekStart,
    }));
  },
});
