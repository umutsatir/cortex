import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppView } from '../types';
import type { MatrixScope } from '../lib/eisenhower';
import { sameShapeSinceV0 } from './persistVersion';

export type Lang = 'en' | 'tr';
export type TimeFormat = '12h' | '24h';
export type WeekStart = 0 | 1; // 0 = Sunday, 1 = Monday
export type DateFormat = 'MM/dd/yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';

interface GeneralStore {
  language: Lang;
  weekStartsOn: WeekStart;
  defaultView: AppView;
  timeFormat: TimeFormat;
  dateFormat: DateFormat;
  /** "Plan my day" fills this window (minutes since midnight). */
  workStart: number;
  workEnd: number;
  /** Break "Plan my day" leaves between tasks and around events, in minutes. */
  breakMinutes: number;
  /** "Plan my day" starts with one short task before the most important one. */
  warmUp: boolean;
  /** macOS notification before a timebox starts. The menu bar item is separate. */
  notifyEnabled: boolean;
  /** Minutes before a timebox to notify. */
  notifyLead: number;
  showMenuBar: boolean;
  /** Notification and review page on the week's last day, at `weeklyReviewHour`:00. */
  weeklyReview: boolean;
  weeklyReviewHour: number;
  /** Week (its first day) whose review was last opened automatically. */
  weeklyReviewShown: string | null;
  /** A global shortcut opens the quick-add box over any app. */
  quickShortcut: boolean;
  /** That shortcut as an accelerator, e.g. "Alt+Space". */
  quickShortcutKeys: string;
  /** Day the "unfinished tasks" banner was dismissed. */
  rolloverDismissed: string | null;
  /** Tasks whose suggested Eisenhower quadrant was dismissed (×). */
  hiddenSuggestions: string[];
  /** Which tasks the Eisenhower matrix shows. */
  matrixScope: MatrixScope;
  setLanguage: (l: Lang) => void;
  setWeekStartsOn: (d: WeekStart) => void;
  setDefaultView: (v: AppView) => void;
  setTimeFormat: (f: TimeFormat) => void;
  setDateFormat: (f: DateFormat) => void;
  setWorkHours: (start: number, end: number) => void;
  setBreakMinutes: (m: number) => void;
  setWarmUp: (v: boolean) => void;
  setNotifyEnabled: (v: boolean) => void;
  setNotifyLead: (m: number) => void;
  setShowMenuBar: (v: boolean) => void;
  setWeeklyReview: (v: boolean) => void;
  setWeeklyReviewHour: (h: number) => void;
  markWeeklyReviewShown: (week: string) => void;
  setQuickShortcut: (v: boolean) => void;
  setQuickShortcutKeys: (v: string) => void;
  dismissRollover: (day: string) => void;
  hideSuggestion: (taskId: string) => void;
  setHiddenSuggestions: (ids: string[]) => void;
  setMatrixScope: (s: MatrixScope) => void;
}

export const useGeneralStore = create<GeneralStore>()(
  persist(
    (set) => ({
      language: 'en',
      weekStartsOn: 1,
      defaultView: 'main',
      timeFormat: '24h',
      dateFormat: 'dd/MM/yyyy',
      workStart: 9 * 60,
      workEnd: 18 * 60,
      breakMinutes: 30,
      warmUp: true,
      notifyEnabled: true,
      notifyLead: 5,
      showMenuBar: true,
      weeklyReview: true,
      weeklyReviewHour: 19,
      weeklyReviewShown: null,
      quickShortcut: true,
      quickShortcutKeys: 'Alt+Space',
      rolloverDismissed: null,
      hiddenSuggestions: [],
      matrixScope: 'week',
      setLanguage: (language) => set({ language }),
      setWeekStartsOn: (weekStartsOn) => set({ weekStartsOn }),
      setDefaultView: (defaultView) => set({ defaultView }),
      setTimeFormat: (timeFormat) => set({ timeFormat }),
      setDateFormat: (dateFormat) => set({ dateFormat }),
      setWorkHours: (workStart, workEnd) => set({ workStart, workEnd }),
      setBreakMinutes: (breakMinutes) => set({ breakMinutes }),
      setWarmUp: (warmUp) => set({ warmUp }),
      setNotifyEnabled: (notifyEnabled) => set({ notifyEnabled }),
      setNotifyLead: (notifyLead) => set({ notifyLead }),
      setShowMenuBar: (showMenuBar) => set({ showMenuBar }),
      setWeeklyReview: (weeklyReview) => set({ weeklyReview }),
      setWeeklyReviewHour: (weeklyReviewHour) => set({ weeklyReviewHour }),
      markWeeklyReviewShown: (weeklyReviewShown) => set({ weeklyReviewShown }),
      setQuickShortcut: (quickShortcut) => set({ quickShortcut }),
      setQuickShortcutKeys: (quickShortcutKeys) => set({ quickShortcutKeys }),
      dismissRollover: (rolloverDismissed) => set({ rolloverDismissed }),
      setMatrixScope: (matrixScope) => set({ matrixScope }),
      setHiddenSuggestions: (hiddenSuggestions) => set({ hiddenSuggestions }),
      hideSuggestion: (id) => set((s) => ({ hiddenSuggestions: [...s.hiddenSuggestions.slice(-499), id] })),
    }),
    { name: 'cortex-general', version: 1, migrate: sameShapeSinceV0<GeneralStore> },
  ),
);
