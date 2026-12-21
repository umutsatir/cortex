import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addTaskFromText,
  clearMatrix,
  clearTimebox,
  deleteWithUndo,
  moveOverdueToToday,
  moveToNextWeek,
  overdueTasks,
  planMyDay,
  requirePaid,
  undoLast,
} from './actions';
import { usePlanStore } from '../store/planStore';
import { FREE } from './plans';
import { useTaskStore } from '../store/taskStore';
import { useGeneralStore } from '../store/generalStore';
import { useLabelStore } from '../store/labelStore';
import { useIntegrationStore } from '../store/integrationStore';
import { byId, makeTask, NOW, pinNow, resetStores, tasks, toastTexts, TODAY } from '../test/stores';

const store = () => useTaskStore.getState();
const seed = (...list: ReturnType<typeof makeTask>[]) => useTaskStore.setState({ tasks: list });
const TOMORROW = '2026-11-27';

beforeEach(() => {
  pinNow();
  resetStores();
  useIntegrationStore.setState({ accounts: [], months: {} });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('addTaskFromText', () => {
  it('returns null and adds nothing for empty or blank text', async () => {
    expect(await addTaskFromText('')).toBeNull();
    expect(await addTaskFromText('   ')).toBeNull();
    expect(tasks()).toEqual([]);
    expect(store().undoStack).toEqual([]);
  });

  it('returns null when only tokens remain (no title)', async () => {
    expect(await addTaskFromText('tomorrow 14:00')).toBeNull();
    expect(tasks()).toEqual([]);
  });

  it('plain text makes an unscheduled task', async () => {
    const t = await addTaskFromText('Write the report');
    expect(t).toMatchObject({ title: 'Write the report', scheduled_date: null, timebox_start: null, label: null });
    expect(tasks()).toHaveLength(1);
  });

  it('sets date, time block, duration, priority and a new label from the text', async () => {
    const t = await addTaskFromText('Call Ali tomorrow 14:00 45m #work !high');
    const labels = useLabelStore.getState().labels;
    expect(labels).toEqual([{ id: expect.any(String), name: 'work', color: '#10B981' }]);
    expect(t).toMatchObject({
      title: 'Call Ali',
      scheduled_date: TOMORROW,
      timebox_start: '14:00',
      timebox_end: '14:45',
      estimated_minutes: 45,
      priority: 'high',
      label: labels[0].id,
    });
  });

  it('reuses an existing label by slug instead of creating one', async () => {
    const deep = useLabelStore.getState().addLabel('Deep work', '#000000');
    const t = await addTaskFromText('Focus #deep-work');
    expect(t?.label).toBe(deep.id);
    expect(useLabelStore.getState().labels).toHaveLength(1);
  });

  it('reuses a capitalised label whatever case the tag is typed in', async () => {
    const inbox = useLabelStore.getState().addLabel('Inbox', '#000000');
    expect((await addTaskFromText('Sort mail #inbox'))?.label).toBe(inbox.id);
    expect((await addTaskFromText('Sort mail #INBOX'))?.label).toBe(inbox.id);
    expect(useLabelStore.getState().labels).toHaveLength(1);
  });

  it('new labels cycle through the preset colors', async () => {
    useLabelStore.getState().addLabel('a', '#000000');
    await addTaskFromText('X #fresh');
    expect(useLabelStore.getState().labels[1]).toMatchObject({ name: 'fresh', color: '#6366F1' });
  });

  it('a time without a date lands on today with a 30 minute block', async () => {
    const t = await addTaskFromText('Standup 9:30');
    expect(t).toMatchObject({
      scheduled_date: TODAY,
      timebox_start: '09:30',
      timebox_end: '10:00',
      estimated_minutes: null,
    });
  });

  it('a repeating task without a date starts today', async () => {
    const t = await addTaskFromText('Gym every day');
    expect(t).toMatchObject({ title: 'Gym', recurrence: 'daily', scheduled_date: TODAY });
  });

  it('defaults apply, parsed values win over them', async () => {
    const a = await addTaskFromText('Plain', { scheduled_date: '2026-12-01', eisenhower_quadrant: 'schedule' });
    expect(a).toMatchObject({ scheduled_date: '2026-12-01', eisenhower_quadrant: 'schedule' });
    const b = await addTaskFromText('Dated tomorrow', { scheduled_date: '2026-12-01' });
    expect(b?.scheduled_date).toBe(TOMORROW);
  });

  it('reads numeric dates month-first when the date format is MM/dd/yyyy', async () => {
    expect((await addTaskFromText('Pay rent 1/2'))?.scheduled_date).toBe('2027-02-01');
    useGeneralStore.setState({ dateFormat: 'MM/dd/yyyy' });
    expect((await addTaskFromText('Pay rent 1/2'))?.scheduled_date).toBe('2027-01-02');
  });

  it('is one undo step', async () => {
    await addTaskFromText('X tomorrow #new');
    expect(store().undoStack.map((e) => e.label)).toEqual(['Add task']);
  });
});

describe('undoLast / deleteWithUndo', () => {
  it('toasts what was undone, or that there was nothing', async () => {
    await undoLast();
    expect(toastTexts()).toEqual(['Nothing to undo']);
    await store().addTask('X');
    await undoLast();
    expect(toastTexts().slice(-1)[0]).toBe('Undone: Add task');
  });

  it('translates the toast', async () => {
    useGeneralStore.setState({ language: 'tr' });
    await undoLast();
    expect(toastTexts()).toHaveLength(1);
    expect(toastTexts()[0]).not.toBe('Nothing to undo');
  });

  it('deleteWithUndo deletes and offers an undo action that restores the task', async () => {
    seed(makeTask({ id: 'a' }));
    await deleteWithUndo('a');
    expect(byId('a')).toBeUndefined();
    const t = (await import('../store/toastStore')).useToastStore.getState().toasts[0];
    expect(t).toMatchObject({ text: 'Task deleted', action: { label: 'Undo' } });
    t.action!.run();
    await vi.waitFor(() => expect(byId('a')).toBeDefined());
  });
});

describe('overdueTasks / moveOverdueToToday', () => {
  const list = () => [
    makeTask({ id: 'old', scheduled_date: '2026-11-20', timebox_start: '09:00', timebox_end: '10:00' }),
    makeTask({ id: 'yesterday-rep', scheduled_date: '2026-11-25', recurrence: 'daily' }),
    makeTask({ id: 'done', scheduled_date: '2026-11-20', is_completed: true }),
    makeTask({ id: 'today', scheduled_date: TODAY }),
    makeTask({ id: 'future', scheduled_date: TOMORROW }),
    makeTask({ id: 'dump', scheduled_date: null }),
  ];

  it('overdueTasks: open tasks scheduled before today, repeating ones included', () => {
    expect(overdueTasks(list(), TODAY).map((x) => x.id)).toEqual(['old', 'yesterday-rep']);
  });

  it('moves overdue tasks to today, clears their timebox, dismisses the banner; one undo restores', async () => {
    seed(...list());
    await moveOverdueToToday();
    expect(byId('old')).toMatchObject({ scheduled_date: TODAY, timebox_start: null, timebox_end: null });
    expect(byId('yesterday-rep')?.scheduled_date).toBe(TODAY);
    expect(byId('done')?.scheduled_date).toBe('2026-11-20');
    expect(useGeneralStore.getState().rolloverDismissed).toBe(TODAY);
    expect(toastTexts()).toEqual(['2 tasks moved to today']);
    expect(store().undoStack.map((e) => e.label)).toEqual(['Move to today']);

    await store().undo();
    expect(byId('old')).toMatchObject({ scheduled_date: '2026-11-20', timebox_start: '09:00', timebox_end: '10:00' });
    expect(byId('yesterday-rep')?.scheduled_date).toBe('2026-11-25');
  });

  it('repeating tasks keep their rhythm: they land on their next occurrence, not on today', async () => {
    seed(
      // Tuesdays; today is a Thursday, so the next one is Dec 1.
      makeTask({ id: 'tue', scheduled_date: '2026-11-17', recurrence: 'week:1:2' }),
      // Mon/Thu: Nov 26 (today) is one of its days.
      makeTask({ id: 'mon-thu', scheduled_date: '2026-11-16', recurrence: 'week:1:1,4' }),
      makeTask({ id: 'plain', scheduled_date: '2026-11-20' }),
    );
    await moveOverdueToToday();
    expect(byId('tue')?.scheduled_date).toBe('2026-12-01');
    expect(byId('mon-thu')?.scheduled_date).toBe(TODAY);
    expect(byId('plain')?.scheduled_date).toBe(TODAY);
    expect(toastTexts()).toEqual(['2 tasks moved to today, 1 repeating tasks moved to their next day']);

    await store().undo();
    expect(byId('tue')?.scheduled_date).toBe('2026-11-17');
  });

  it('a repeating task past its due date has no next day: it goes to today', async () => {
    seed(makeTask({ id: 'ended', scheduled_date: '2026-11-17', recurrence: 'week:1:2', due_date: '2026-11-24' }));
    await moveOverdueToToday();
    expect(byId('ended')?.scheduled_date).toBe(TODAY);
  });

  it('does nothing (no toast, no dismissal) when nothing is overdue', async () => {
    seed(makeTask({ scheduled_date: TODAY }));
    await moveOverdueToToday();
    expect(toastTexts()).toEqual([]);
    expect(useGeneralStore.getState().rolloverDismissed).toBeNull();
    expect(store().undoStack).toEqual([]);
  });
});

describe('moveToNextWeek', () => {
  it('moves open tasks a week ahead, drops their blocks, skips finished ones; one undo restores', async () => {
    seed(
      makeTask({ id: 'a', scheduled_date: '2026-11-25', timebox_start: '09:00', timebox_end: '10:00' }),
      makeTask({ id: 'b', scheduled_date: TODAY }),
      makeTask({ id: 'done', scheduled_date: TODAY, is_completed: true }),
      makeTask({ id: 'other', scheduled_date: TODAY }),
    );
    await moveToNextWeek(['a', 'b', 'done']);
    expect(byId('a')).toMatchObject({ scheduled_date: '2026-12-02', timebox_start: null, timebox_end: null });
    expect(byId('b')?.scheduled_date).toBe('2026-12-03');
    expect(byId('done')?.scheduled_date).toBe(TODAY);
    expect(byId('other')?.scheduled_date).toBe(TODAY);
    expect(toastTexts()).toEqual(['2 tasks moved to next week']);
    expect(store().undoStack.map((e) => e.label)).toEqual(['Move to next week']);

    await store().undo();
    expect(byId('a')).toMatchObject({ scheduled_date: '2026-11-25', timebox_start: '09:00' });
    expect(byId('b')?.scheduled_date).toBe(TODAY);
  });

  it('does nothing when no listed task is open', async () => {
    seed(makeTask({ id: 'done', scheduled_date: TODAY, is_completed: true }));
    await moveToNextWeek(['done', 'missing']);
    expect(toastTexts()).toEqual([]);
    expect(store().undoStack).toEqual([]);
  });
});

describe('clearTimebox', () => {
  it("takes the day's open blocks out of the timebox; completed and other days stay", async () => {
    seed(
      makeTask({ id: 'a', scheduled_date: TODAY, timebox_start: '09:00', timebox_end: '10:00' }),
      makeTask({ id: 'b', scheduled_date: TODAY, timebox_start: '11:00', timebox_end: '11:30' }),
      makeTask({ id: 'done', scheduled_date: TODAY, timebox_start: '08:00', timebox_end: '08:30', is_completed: true }),
      makeTask({ id: 'other', scheduled_date: TOMORROW, timebox_start: '09:00', timebox_end: '10:00' }),
    );
    await clearTimebox();
    expect(byId('a')).toMatchObject({ scheduled_date: TODAY, timebox_start: null, timebox_end: null });
    expect(byId('b')).toMatchObject({ timebox_start: null, timebox_end: null });
    expect(byId('done')?.timebox_start).toBe('08:00');
    expect(byId('other')?.timebox_start).toBe('09:00');
    expect(toastTexts()).toEqual(['2 blocks cleared']);

    expect(await store().undo()).toBe('Clear timebox');
    expect(byId('a')?.timebox_start).toBe('09:00');
    expect(byId('b')?.timebox_start).toBe('11:00');
  });

  it('uses an explicit date over the timebox date', async () => {
    seed(makeTask({ id: 'x', scheduled_date: TOMORROW, timebox_start: '09:00', timebox_end: '10:00' }));
    await clearTimebox(TOMORROW);
    expect(byId('x')?.timebox_start).toBeNull();
  });

  it('says there is nothing to clear', async () => {
    await clearTimebox();
    expect(toastTexts()).toEqual(['Nothing to clear']);
    expect(store().undoStack).toEqual([]);
  });
});

describe('clearMatrix', () => {
  it('clears saved quadrants in scope, hides suggestions, and one undo restores both', async () => {
    useGeneralStore.setState({ matrixScope: 'week', hiddenSuggestions: ['prev-hidden'] });
    seed(
      makeTask({ id: 'saved', scheduled_date: TODAY, eisenhower_quadrant: 'do_first' }),
      makeTask({ id: 'suggested', scheduled_date: '2026-11-24', priority: 'high' }),
      makeTask({ id: 'plain', scheduled_date: '2026-11-29' }),
      makeTask({ id: 'next-week', scheduled_date: '2026-12-01', eisenhower_quadrant: 'schedule' }),
    );
    await clearMatrix();

    expect(byId('saved')?.eisenhower_quadrant).toBeNull();
    expect(byId('next-week')?.eisenhower_quadrant).toBe('schedule');
    // Every in-scope task is hidden, not only the ones that had a suggestion.
    expect(useGeneralStore.getState().hiddenSuggestions).toEqual(['prev-hidden', 'saved', 'suggested', 'plain']);
    expect(toastTexts()).toEqual(['2 tasks removed from the matrix']);
    expect(store().undoStack.map((e) => e.label)).toEqual(['Clear matrix']);

    expect(await store().undo()).toBe('Clear matrix');
    expect(byId('saved')?.eisenhower_quadrant).toBe('do_first');
    expect(useGeneralStore.getState().hiddenSuggestions).toEqual(['prev-hidden']);
  });

  it('ignores suggestions that are already hidden and says when nothing is left', async () => {
    useGeneralStore.setState({ matrixScope: 'today', hiddenSuggestions: ['s'] });
    seed(makeTask({ id: 's', scheduled_date: TODAY, priority: 'high' }), makeTask({ scheduled_date: TODAY }));
    await clearMatrix();
    expect(toastTexts()).toEqual(['Nothing to clear']);
    expect(useGeneralStore.getState().hiddenSuggestions).toEqual(['s']);
    expect(store().undoStack).toEqual([]);
  });

  it("'all' scope covers every open task, brain dump included", async () => {
    useGeneralStore.setState({ matrixScope: 'all' });
    seed(
      makeTask({ id: 'dump', scheduled_date: null, eisenhower_quadrant: 'eliminate' }),
      makeTask({ id: 'done', is_completed: true, eisenhower_quadrant: 'eliminate' }),
    );
    await clearMatrix();
    expect(byId('dump')?.eisenhower_quadrant).toBeNull();
    expect(byId('done')?.eisenhower_quadrant).toBe('eliminate');
  });

  it('keeps only the last 500 hidden ids', async () => {
    const many = Array.from({ length: 499 }, (_, i) => `h${i}`);
    useGeneralStore.setState({ matrixScope: 'today', hiddenSuggestions: many });
    seed(
      makeTask({ id: 'a', scheduled_date: TODAY, eisenhower_quadrant: 'do_first' }),
      makeTask({ id: 'b', scheduled_date: TODAY }),
    );
    await clearMatrix();
    const hidden = useGeneralStore.getState().hiddenSuggestions;
    expect(hidden).toHaveLength(500);
    expect(hidden[0]).toBe('h1');
    expect(hidden.slice(-2)).toEqual(['a', 'b']);
  });
});

describe('planMyDay (no calendar accounts)', () => {
  it('places unscheduled tasks inside work hours with the break, most important first', async () => {
    seed(
      makeTask({ id: 'long', scheduled_date: TOMORROW, estimated_minutes: 60 }),
      makeTask({ id: 'hi', scheduled_date: TOMORROW, estimated_minutes: 60, priority: 'high' }),
      makeTask({ id: 'short', scheduled_date: TOMORROW, estimated_minutes: 15 }),
      makeTask({ id: 'fixed', scheduled_date: TOMORROW, timebox_start: '12:00', timebox_end: '13:00' }),
      makeTask({ id: 'done', scheduled_date: TOMORROW, is_completed: true }),
      makeTask({ id: 'other-day', scheduled_date: TODAY }),
    );
    await planMyDay(TOMORROW);
    // Work hours 09:00-18:00, 30 min break, warm-up: the short task opens the day.
    expect(byId('short')).toMatchObject({ timebox_start: '09:00', timebox_end: '09:15' });
    expect(byId('hi')).toMatchObject({ timebox_start: '09:45', timebox_end: '10:45' });
    // 11:15-12:15 would run into the fixed 12:00 block (plus break), so it goes after it.
    expect(byId('long')).toMatchObject({ timebox_start: '13:30', timebox_end: '14:30' });
    expect(byId('fixed')).toMatchObject({ timebox_start: '12:00', timebox_end: '13:00' });
    expect(byId('done')?.timebox_start).toBeNull();
    expect(byId('other-day')?.timebox_start).toBeNull();
    expect(toastTexts()).toEqual(['3 tasks planned']);

    expect(await store().undo()).toBe('Plan my day');
    expect(['short', 'hi', 'long'].map((id) => byId(id)?.timebox_start)).toEqual([null, null, null]);
  });

  it('starts from now (rounded up to 15 min) when planning today', async () => {
    useTaskStore.setState({ timeboxDate: TODAY });
    pinNow(new Date(2026, 10, 26, 10, 7));
    seed(makeTask({ id: 'a', scheduled_date: TODAY, estimated_minutes: 30 }));
    await planMyDay();
    expect(byId('a')).toMatchObject({ timebox_start: '10:15', timebox_end: '10:45' });
  });

  it('respects custom work hours, break and warm-up off', async () => {
    useGeneralStore.setState({ workStart: 8 * 60, workEnd: 10 * 60, breakMinutes: 0, warmUp: false });
    seed(
      makeTask({ id: 'hi', scheduled_date: TOMORROW, estimated_minutes: 60, priority: 'high' }),
      makeTask({ id: 'short', scheduled_date: TOMORROW, estimated_minutes: 15 }),
      makeTask({ id: 'big', scheduled_date: TOMORROW, estimated_minutes: 120 }),
    );
    await planMyDay(TOMORROW);
    expect(byId('hi')).toMatchObject({ timebox_start: '08:00', timebox_end: '09:00' });
    expect(byId('short')).toMatchObject({ timebox_start: '09:00', timebox_end: '09:15' });
    expect(byId('big')?.timebox_start).toBeNull();
    expect(toastTexts()).toEqual(["2 tasks planned · 1 didn't fit"]);
  });

  it('places nothing and says so when there are no candidates', async () => {
    seed(
      makeTask({ scheduled_date: TOMORROW, timebox_start: '09:00', timebox_end: '10:00' }),
      makeTask({ scheduled_date: TOMORROW, is_completed: true }),
    );
    await planMyDay(TOMORROW);
    expect(toastTexts()).toEqual(['No unscheduled tasks on this day']);
    expect(store().undoStack).toEqual([]);
  });

  it('says there is no free time when nothing fits', async () => {
    useGeneralStore.setState({ workStart: 9 * 60, workEnd: 9 * 60 + 15 });
    seed(makeTask({ id: 'a', scheduled_date: TOMORROW, estimated_minutes: 60 }));
    await planMyDay(TOMORROW);
    expect(byId('a')?.timebox_start).toBeNull();
    expect(toastTexts()).toEqual(['No free time left in your work hours']);
    expect(store().undoStack).toEqual([]);
  });

  it('defaults to the timebox date', async () => {
    useTaskStore.setState({ timeboxDate: TOMORROW });
    seed(makeTask({ id: 'a', scheduled_date: TOMORROW }));
    await planMyDay();
    expect(byId('a')).toMatchObject({ timebox_start: '09:00', timebox_end: '09:30' });
  });
});

// Sanity: the pinned clock really is the one the actions read.
it('pinned clock', () => {
  expect(new Date().toISOString()).toBe(NOW.toISOString());
});

describe('requirePaid', () => {
  afterEach(() => usePlanStore.setState({ entitlement: FREE }));

  it('refuses a paid feature on the free plan and points to the plans', () => {
    usePlanStore.setState({ entitlement: FREE });
    expect(requirePaid('sync')).toBe(false);
    expect(toastTexts()).toContain('Sync is part of Cortex Pro');
  });

  it('allows it on a paid plan, quietly', () => {
    usePlanStore.setState({ entitlement: { plan: 'pro', paidUntil: '2999-01-01' } });
    expect(requirePaid('sync')).toBe(true);
    expect(toastTexts()).toEqual([]);
  });
});
