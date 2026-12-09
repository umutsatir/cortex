import { useCallback, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import { AnimatePresence, motion } from 'framer-motion';
import { BrainDump } from '../brain-dump/BrainDump';
import { WeeklyTimeline } from '../weekly/WeeklyTimeline';
import { MonthView } from '../monthly/MonthView';
import { Timebox } from '../timebox/Timebox';
import { TodayFocus } from '../today/TodayFocus';
import { TaskDetailPanel } from '../brain-dump/TaskDetailPanel';
import { TaskDragCard } from '../brain-dump/TaskItem';
import { useLabelStore } from '../../store/labelStore';
import { useTaskStore } from '../../store/taskStore';
import { SIDE_PANEL_W, TIMEBOX_W } from '../../lib/layout';
import { UpdateBanner } from '../updater/UpdateBanner';
import { Toaster } from '../common/Toaster';
import { QuickOverlay } from '../quick/QuickOverlay';
import { CommandPalette } from '../common/CommandPalette';
import { StatsDialog } from '../common/StatsDialog';
import { WeeklyReviewDialog } from '../review/WeeklyReviewDialog';
import { useBackground } from '../../hooks/useBackground';
import { useAppDnd } from '../../hooks/useAppDnd';
import { useAppEvents } from '../../hooks/useAppEvents';
import { useGlobalShortcuts } from '../../hooks/useGlobalShortcuts';
import { useWeeklyReview } from '../../hooks/useWeeklyReview';
import { loadSettings } from '../../store/settingsSync';
import { useAccountStore } from '../../store/accountStore';
import { useSync } from '../../hooks/useSync';
import { useSubtaskStore } from '../../store/subtaskStore';

// Views swap instantly and only fade in. They used to go through AnimatePresence
// mode="wait", which also waits for every exit animation inside the old view (side panels,
// cards, springs settling): up to ~0.7s of empty grey between views.
// The new view focuses in: a light blur and a hint of scale clearing as it fades up. The
// filter is dropped at the end so the view doesn't stay on a composited layer.
const VIEW_ENTER = { duration: 0.22, ease: [0.2, 0.7, 0.2, 1] } as const;
const VIEW_FROM = { opacity: 0, filter: 'blur(6px)', scale: 0.995 };
const VIEW_TO = { opacity: 1, filter: 'blur(0px)', scale: 1, transitionEnd: { filter: 'none' } };

export function AppShell() {
  const { currentView, init, showBrainDump, showTimebox } = useTaskStore(
    useShallow((s) => ({
      currentView: s.currentView,
      init: s.init,
      showBrainDump: s.showBrainDump,
      showTimebox: s.showTimebox,
    })),
  );

  const { activeTask, contextProps } = useAppDnd();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  // Open with the week to show (undefined = the current one), closed when null.
  const [review, setReview] = useState<{ week?: string } | null>(null);
  const togglePalette = useCallback(() => setPaletteOpen((v) => !v), []);
  const showStats = useCallback(() => setStatsOpen(true), []);
  const showReview = useCallback((week?: string) => setReview({ week }), []);

  const loadLabels = useLabelStore((s) => s.load);
  useEffect(() => {
    void init();
    void loadLabels();
    void loadSettings();
    void useSubtaskStore.getState().load();
    // In the background: the app never waits for the account (or the network).
    void useAccountStore.getState().init();
  }, [init, loadLabels]);
  useBackground();
  useSync();
  useAppEvents(showStats, showReview);
  useWeeklyReview();
  useGlobalShortcuts(togglePalette);

  return (
    <DndContext
      {...contextProps}
      // Handing focus back to the card after a drop shows a focus ring in WebKit.
      accessibility={{ restoreFocus: false }}
    >
      <div className="absolute inset-0 flex overflow-hidden bg-[var(--bg)]">
        {currentView !== 'today' ? (
          <motion.div
            key="main"
            className="flex flex-1 overflow-hidden"
            initial={VIEW_FROM}
            animate={VIEW_TO}
            transition={VIEW_ENTER}
          >
            <AnimatePresence initial={false}>
              {showBrainDump && (
                <motion.div
                  key="braindump"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: SIDE_PANEL_W, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden flex-shrink-0 h-full"
                >
                  <BrainDump />
                </motion.div>
              )}
            </AnimatePresence>
            {/* Week and month swap in place; the side panels stay put. */}
            <motion.div
              key={currentView}
              className="flex flex-1 min-w-0"
              initial={VIEW_FROM}
              animate={VIEW_TO}
              transition={VIEW_ENTER}
            >
              {currentView === 'month' ? <MonthView /> : <WeeklyTimeline />}
            </motion.div>
            <AnimatePresence initial={false}>
              {showTimebox && (
                <motion.div
                  key="timebox"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: TIMEBOX_W, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden flex-shrink-0 h-full"
                >
                  <Timebox />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key="today"
            className="flex flex-1 overflow-hidden"
            initial={VIEW_FROM}
            animate={VIEW_TO}
            transition={VIEW_ENTER}
          >
            <TodayFocus />
          </motion.div>
        )}
      </div>

      <TaskDetailPanel />
      <UpdateBanner />
      <QuickOverlay />
      <Toaster />
      <AnimatePresence>
        {paletteOpen && (
          <CommandPalette key="palette" onClose={() => setPaletteOpen(false)} onOpenStats={() => setStatsOpen(true)} />
        )}
        {statsOpen && <StatsDialog key="stats" onClose={() => setStatsOpen(false)} />}
        {review && <WeeklyReviewDialog key="review" week={review.week} onClose={() => setReview(null)} />}
      </AnimatePresence>

      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' }}>
        {activeTask && <TaskDragCard title={activeTask.title} />}
      </DragOverlay>
    </DndContext>
  );
}
