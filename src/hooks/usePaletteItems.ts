import { useMemo } from 'react';
import { format, parseISO, type Locale } from 'date-fns';
import { useTaskStore } from '../store/taskStore';
import { useIntegrationStore } from '../store/integrationStore';
import { openQuickOverlay } from '../store/quickStore';
import {
  clearMatrix,
  clearTimebox,
  moveOverdueToToday,
  overdueTasks,
  parseInput,
  planMyDay,
  undoLast,
} from '../lib/actions';
import { openWeeklyReview } from '../lib/appEvents';
import { fold, jumpDate, matchByTitle, matchTasks, type PaletteItem } from '../lib/palette';
import type { Task } from '../types';
import { useT } from './useT';
import { useDateLocale } from './useDateLocale';

type Translate = (key: string) => string;
/** Wraps an item's action so the palette closes first. */
type Closing = (fn: () => void) => () => void;

interface Options {
  onClose: () => void;
  onOpenStats: () => void;
}

/** The palette's rows for `query`: a date jump, matching tasks, then matching commands. */
export function usePaletteItems(query: string, { onClose, onOpenStats }: Options): PaletteItem[] {
  const tasks = useTaskStore((s) => s.tasks);
  const today = useTaskStore((s) => s.today);
  const t = useT();
  const locale = useDateLocale();

  return useMemo<PaletteItem[]>(() => {
    const close: Closing = (fn) => () => {
      onClose();
      fn();
    };
    const q = fold(query.trim());

    const date = jumpDate(query.trim() ? parseInput(query) : null);
    const jump: PaletteItem[] = date ? [dateJumpItem(date, close, t, locale)] : [];
    const taskItems = matchTasks(tasks, q).map((task) => taskItem(task, close, t, locale));
    const actions = commandItems({ tasks, today, close, t, onOpenStats });
    return [...jump, ...taskItems, ...matchByTitle(actions, q)];
  }, [query, tasks, today, t, locale, onClose, onOpenStats]);
}

function dateJumpItem(date: string, close: Closing, t: Translate, locale: Locale): PaletteItem {
  const s = useTaskStore.getState();
  return {
    id: 'jump',
    group: 'Go to',
    title: `${t('Go to')} ${format(parseISO(date), 'EEEE, d MMMM', { locale })}`,
    run: close(() => {
      s.setView('main');
      s.goToDate(date);
    }),
  };
}

function taskItem(task: Task, close: Closing, t: Translate, locale: Locale): PaletteItem {
  const s = useTaskStore.getState();
  return {
    id: `task:${task.id}`,
    group: 'Tasks',
    title: task.title,
    done: task.is_completed,
    hint: task.scheduled_date ? format(parseISO(task.scheduled_date), 'd MMM', { locale }) : t('Brain Dump'),
    run: close(() => {
      if (task.scheduled_date) {
        s.setView('main');
        s.goToDate(task.scheduled_date);
      }
      s.selectTask(task.id);
    }),
  };
}

interface CommandDeps {
  tasks: Task[];
  today: string;
  close: Closing;
  t: Translate;
  onOpenStats: () => void;
}

function commandItems({ tasks, today, close, t, onOpenStats }: CommandDeps): PaletteItem[] {
  const s = useTaskStore.getState();
  const overdue = overdueTasks(tasks, today).length;
  return [
    {
      id: 'new',
      group: 'Actions',
      title: t('New task'),
      hint: 'N',
      run: close(() => openQuickOverlay(s.currentView, today)),
    },
    {
      id: 'plan',
      group: 'Actions',
      title: t('Plan my day'),
      hint: 'P',
      run: close(() => {
        void planMyDay();
      }),
    },
    {
      id: 'clear',
      group: 'Actions',
      title: t('Clear timebox'),
      hint: 'C',
      run: close(() => {
        void clearTimebox();
      }),
    },
    {
      id: 'clear-matrix',
      group: 'Actions',
      title: t('Clear matrix'),
      run: close(() => {
        void clearMatrix();
      }),
    },
    ...(overdue
      ? [
          {
            id: 'rollover',
            group: 'Actions' as const,
            title: `${t('Move to today')} (${overdue})`,
            run: close(() => {
              void moveOverdueToToday();
            }),
          },
        ]
      : []),
    {
      id: 'undo',
      group: 'Actions',
      title: t('Undo'),
      hint: '⌘Z',
      run: close(() => {
        void undoLast();
      }),
    },
    { id: 'stats', group: 'Actions', title: t('Stats'), run: close(onOpenStats) },
    { id: 'review', group: 'Actions', title: t('Weekly review'), run: close(() => openWeeklyReview()) },
    {
      id: 'refresh',
      group: 'Actions',
      title: t('Refresh calendars'),
      run: close(() => {
        void useIntegrationStore.getState().ensureEvents(s.timeboxDate, { force: true });
      }),
    },
    {
      id: 'settings',
      group: 'Actions',
      title: t('Settings'),
      hint: ',',
      run: close(() => window.dispatchEvent(new Event('cortex:open-settings'))),
    },
    { id: 'sidebar', group: 'Actions', title: t('Toggle sidebar'), hint: 'B', run: close(s.toggleBrainDump) },
    { id: 'timebox', group: 'Actions', title: t('Toggle timebox'), hint: 'T', run: close(s.toggleTimebox) },
    {
      id: 'today',
      group: 'Go to',
      title: t('Today'),
      run: close(() => {
        s.goToDate(today);
      }),
    },
    { id: 'week', group: 'Go to', title: t('Week view'), hint: 'V', run: close(() => s.setView('main')) },
    { id: 'month', group: 'Go to', title: t('Month view'), hint: 'V', run: close(() => s.setView('month')) },
    { id: 'focus', group: 'Go to', title: t('Focus view'), hint: 'V', run: close(() => s.setView('today')) },
    {
      id: 'next',
      group: 'Go to',
      title: t('Next week'),
      run: close(() => {
        s.setView('main');
        s.navigateWeek('next');
      }),
    },
    {
      id: 'prev',
      group: 'Go to',
      title: t('Previous week'),
      run: close(() => {
        s.setView('main');
        s.navigateWeek('prev');
      }),
    },
  ];
}
