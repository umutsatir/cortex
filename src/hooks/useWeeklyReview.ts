// On the week's last day in the evening: a notification, and the review opens in the app
// (clicking the notification brings Cortex to the front, where it's waiting).
import { useEffect } from 'react';
import { useGeneralStore } from '../store/generalStore';
import { useTaskStore } from '../store/taskStore';
import { computeWeeklyReview, dueReviewWeek } from '../lib/weeklyReview';
import { openWeeklyReview } from '../lib/appEvents';
import { notify } from '../lib/notify';
import { isTauri } from '../lib/platform';
import { translate } from '../i18n';

const CHECK_MS = 60_000;

export function useWeeklyReview() {
  useEffect(() => {
    function check() {
      const { weeklyReview, weeklyReviewHour, weeklyReviewShown, weekStartsOn, language } = useGeneralStore.getState();
      // Waits for the tasks to load so the numbers are right.
      if (!weeklyReview || !useTaskStore.getState().initialized) return;
      const week = dueReviewWeek(new Date(), weekStartsOn, weeklyReviewHour, weeklyReviewShown);
      if (!week) return;
      useGeneralStore.getState().markWeeklyReviewShown(week);
      const { done, planned } = computeWeeklyReview(useTaskStore.getState().tasks, week);
      if (done + planned === 0) return; // nothing to look back on (e.g. a fresh install)
      openWeeklyReview(week);
      // Someone looking at Cortex already sees the review; the notification is for everyone else.
      if (!isTauri || document.hasFocus()) return;
      const tr = (k: string) => translate(k, language);
      const body = tr('{done} of {planned} tasks done this week. Look back and plan the next one.')
        .replace('{done}', String(done))
        .replace('{planned}', String(planned));
      notify(tr('Your week in review'), body).catch((e: unknown) => {
        console.error('Weekly review notification failed:', e);
      });
    }

    check();
    const unsubscribe = useTaskStore.subscribe((s, prev) => {
      if (s.initialized && !prev.initialized) check();
    });
    const id = setInterval(check, CHECK_MS);
    window.addEventListener('focus', check);
    return () => {
      unsubscribe();
      clearInterval(id);
      window.removeEventListener('focus', check);
    };
  }, []);
}
