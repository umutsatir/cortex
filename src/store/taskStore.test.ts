import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { format } from 'date-fns';
import { useTaskStore } from './taskStore';
import { useGeneralStore } from './generalStore';
import { setTaskRepo } from './tasks/writes';
import { createMemoryTaskRepo, type TaskRepo } from '../lib/taskRepo';
import { derivedId } from '../lib/ids';
import { advance, byId, makeTask, NOW, pinNow, resetStores, tasks, toastTexts, TODAY } from '../test/stores';

const store = () => useTaskStore.getState();
const seed = (...list: ReturnType<typeof makeTask>[]) => useTaskStore.setState({ tasks: list });
const ymd = (d: Date) => format(d, 'yyyy-MM-dd');

beforeEach(() => {
  pinNow();
  resetStores();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('taskStore: CRUD', () => {
  it('addTask fills every field with a default and appends the task', async () => {
    const t = await store().addTask('Write report');
    expect(t).toEqual({
      id: expect.any(String),
      title: 'Write report',
      is_completed: false,
      scheduled_date: null,
      timebox_start: null,
      timebox_end: null,
      eisenhower_quadrant: null,
      due_date: null,
      estimated_minutes: null,
      priority: null,
      label: null,
      notes: null,
      recurrence: null,
      completed_at: null,
      created_at: NOW.toISOString(),
      updated_at: NOW.toISOString(),
    });
    expect(tasks()).toEqual([t]);
  });

  it('addTask applies extras over the defaults and keeps insertion order', async () => {
    const t = await store().addTask('X', {
      scheduled_date: TODAY,
      priority: 'high',
      estimated_minutes: 45,
      is_completed: true,
    });
    expect(t).toMatchObject({ scheduled_date: TODAY, priority: 'high', estimated_minutes: 45, is_completed: true });
    await store().addTask('Y');
    expect(tasks().map((x) => x.title)).toEqual(['X', 'Y']);
  });

  it('updateTask merges fields and bumps updated_at', async () => {
    seed(makeTask({ id: 'a', title: 'Old' }));
    advance(60_000);
    await store().updateTask('a', { title: 'New', priority: 'low' });
    expect(byId('a')).toMatchObject({
      title: 'New',
      priority: 'low',
      updated_at: new Date(NOW.getTime() + 60_000).toISOString(),
    });
  });

  it('deleteTask removes the task and clears the selection only if it was selected', async () => {
    seed(makeTask({ id: 'a' }), makeTask({ id: 'b' }));
    store().selectTask('b');
    await store().deleteTask('a');
    expect(tasks().map((x) => x.id)).toEqual(['b']);
    expect(store().selectedTaskId).toBe('b');
    await store().deleteTask('b');
    expect(tasks()).toEqual([]);
    expect(store().selectedTaskId).toBeNull();
  });

  it('init loads the stored tasks once and marks the store initialized', async () => {
    setTaskRepo(createMemoryTaskRepo([makeTask({ id: 'a' })]));
    await store().init();
    expect(store().initialized).toBe(true);
    expect(tasks().map((x) => x.id)).toEqual(['a']);
    seed();
    await store().init();
    expect(tasks()).toEqual([]);
  });

  it('writes reach the repo', async () => {
    const repo = createMemoryTaskRepo();
    setTaskRepo(repo);
    const t = await store().addTask('X');
    await store().updateTask(t.id, { title: 'Y' });
    expect((await repo.getAll()).map((x) => x.title)).toEqual(['Y']);
    await store().undo();
    expect((await repo.getAll()).map((x) => x.title)).toEqual(['X']);
    await store().deleteTask(t.id);
    expect(await repo.getAll()).toEqual([]);
  });
});

describe('taskStore: storage failures', () => {
  const failing = (): TaskRepo => {
    const fail = () => Promise.reject(new Error('disk I/O error'));
    return { getAll: fail, create: fail, update: fail, delete: fail, replace: fail };
  };
  let consoleError: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    setTaskRepo(failing());
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    consoleError.mockRestore();
  });

  it('init keeps in-memory tasks, marks the store initialized and tells the user', async () => {
    seed(makeTask({ id: 'a' }));
    await store().init();
    expect(store().initialized).toBe(true);
    expect(tasks().map((x) => x.id)).toEqual(['a']);
    expect(toastTexts()).toEqual(['Couldn’t load your tasks.']);
    expect(consoleError).toHaveBeenCalledOnce();
  });

  it('a failed write keeps the change on screen, logs it and shows one toast without throwing', async () => {
    const t = await store().addTask('X');
    await expect(store().updateTask(t.id, { title: 'Y' })).resolves.toBeUndefined();
    await store().toggleComplete(t.id);
    expect(byId(t.id)).toMatchObject({ title: 'Y', is_completed: true });
    expect(toastTexts()).toEqual(['Couldn’t save your change. It may be gone after Cortex restarts.']);
    expect(consoleError).toHaveBeenCalledTimes(3);
    expect(await store().undo()).toBe('Complete task');
    expect(byId(t.id)).toMatchObject({ is_completed: false });
  });

  it('the toast is translated', async () => {
    useGeneralStore.setState({ language: 'tr' });
    await store().deleteTask('missing');
    expect(toastTexts()).toEqual(['Değişiklik kaydedilemedi. Cortex yeniden açılınca kaybolabilir.']);
  });
});

describe('taskStore: undo', () => {
  it('returns null when there is nothing to undo', async () => {
    expect(await store().undo()).toBeNull();
  });

  it('undoes an add', async () => {
    const t = await store().addTask('X');
    expect(await store().undo()).toBe('Add task');
    expect(byId(t.id)).toBeUndefined();
    expect(store().undoStack).toEqual([]);
  });

  it('undoes an edit, restoring the whole previous task', async () => {
    const original = makeTask({ id: 'a', title: 'Old' });
    seed(original);
    await store().updateTask('a', { title: 'New' });
    expect(await store().undo()).toBe('Edit task');
    expect(byId('a')).toEqual(original);
  });

  it('undoes a delete, putting the task back (at the end of the list)', async () => {
    const a = makeTask({ id: 'a' });
    seed(a, makeTask({ id: 'b' }));
    await store().deleteTask('a');
    expect(await store().undo()).toBe('Delete task');
    expect(tasks().map((x) => x.id)).toEqual(['b', 'a']);
    expect(byId('a')).toEqual(a);
  });

  it('undoes a move (reschedule + timebox change)', async () => {
    seed(makeTask({ id: 'a', scheduled_date: '2026-11-25', timebox_start: '09:00', timebox_end: '10:00' }));
    await store().updateTask('a', { scheduled_date: TODAY, timebox_start: null, timebox_end: null });
    await store().undo();
    expect(byId('a')).toMatchObject({ scheduled_date: '2026-11-25', timebox_start: '09:00', timebox_end: '10:00' });
  });

  it('undoes steps in reverse order', async () => {
    seed(makeTask({ id: 'a', title: 'v0' }));
    await store().updateTask('a', { title: 'v1' });
    await store().deleteTask('a');
    expect(await store().undo()).toBe('Delete task');
    expect(byId('a')?.title).toBe('v1');
    expect(await store().undo()).toBe('Edit task');
    expect(byId('a')?.title).toBe('v0');
  });

  it('coalesces edits to the same fields of the same task within 1500 ms', async () => {
    seed(makeTask({ id: 'a', title: '' }));
    await store().updateTask('a', { title: 'H' });
    advance(1000);
    await store().updateTask('a', { title: 'He' });
    advance(1000); // 2000 ms after the first edit, but only 1000 after the last: the window slides
    await store().updateTask('a', { title: 'Hey' });
    expect(store().undoStack).toHaveLength(1);
    await store().undo();
    expect(byId('a')?.title).toBe('');
  });

  it('makes a new step once 1500 ms have passed since the last edit', async () => {
    seed(makeTask({ id: 'a', title: '' }));
    await store().updateTask('a', { title: 'H' });
    advance(1500);
    await store().updateTask('a', { title: 'He' });
    expect(store().undoStack).toHaveLength(2);
    await store().undo();
    expect(byId('a')?.title).toBe('H');
  });

  it('does not coalesce edits to different fields or different tasks', async () => {
    seed(makeTask({ id: 'a' }), makeTask({ id: 'b' }));
    await store().updateTask('a', { title: 'x' });
    await store().updateTask('a', { notes: 'y' });
    await store().updateTask('b', { notes: 'z' });
    expect(store().undoStack).toHaveLength(3);
  });

  it('coalescing keys on the sorted field set', async () => {
    seed(makeTask({ id: 'a' }));
    await store().updateTask('a', { timebox_start: '09:00', timebox_end: '10:00' });
    await store().updateTask('a', { timebox_end: '11:00', timebox_start: '10:00' });
    expect(store().undoStack).toHaveLength(1);
  });

  it('keeps at most 50 undo steps', async () => {
    for (let i = 0; i < 55; i++) await store().addTask(`t${i}`);
    expect(store().undoStack).toHaveLength(50);
  });
});

describe('taskStore: batch', () => {
  it('records several changes as one undo step with the batch label', async () => {
    seed(makeTask({ id: 'a', title: 'A' }), makeTask({ id: 'b', title: 'B' }));
    await store().batch('Bulk', async () => {
      await store().updateTask('a', { title: 'A2' });
      await store().updateTask('a', { notes: 'n' });
      await store().deleteTask('b');
      await store().addTask('C');
    });
    expect(store().undoStack).toHaveLength(1);
    expect(store().undoStack[0].label).toBe('Bulk');
    expect(await store().undo()).toBe('Bulk');
    expect(tasks().map((x) => [x.id, x.title, x.notes])).toEqual([
      ['a', 'A', null],
      ['b', 'B', null],
    ]);
  });

  it('calls onUndo when the batch is undone, even if no task changed', async () => {
    const onUndo = vi.fn();
    await store().batch('Only extra state', async () => {}, onUndo);
    expect(store().undoStack).toHaveLength(1);
    expect(onUndo).not.toHaveBeenCalled();
    await store().undo();
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it('records nothing for an empty batch without onUndo', async () => {
    await store().batch('Nothing', async () => {});
    expect(store().undoStack).toEqual([]);
  });

  it('nested batches join the outer one', async () => {
    seed(makeTask({ id: 'a', title: 'A' }));
    await store().batch('Outer', async () => {
      await store().batch('Inner', async () => {
        await store().updateTask('a', { title: 'A2' });
      });
      await store().addTask('B');
    });
    expect(store().undoStack.map((e) => e.label)).toEqual(['Outer']);
  });

  it('still records the step when fn throws', async () => {
    seed(makeTask({ id: 'a', title: 'A' }));
    await expect(
      store().batch('Boom', async () => {
        await store().updateTask('a', { title: 'A2' });
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(store().undoStack.map((e) => e.label)).toEqual(['Boom']);
    await store().undo();
    expect(byId('a')?.title).toBe('A');
  });
});

describe('taskStore: toggleComplete', () => {
  it('completes and reopens a normal task, setting and clearing completed_at', async () => {
    seed(makeTask({ id: 'a', scheduled_date: TODAY }));
    await store().toggleComplete('a');
    expect(byId('a')).toMatchObject({ is_completed: true, completed_at: NOW.toISOString() });
    expect(store().undoStack.slice(-1)[0]?.label).toBe('Complete task');
    await store().toggleComplete('a');
    expect(byId('a')).toMatchObject({ is_completed: false, completed_at: null });
    expect(store().undoStack.slice(-1)[0]?.label).toBe('Reopen task');
    expect(tasks()).toHaveLength(1);
  });

  it('ignores unknown ids', async () => {
    await store().toggleComplete('nope');
    expect(store().undoStack).toEqual([]);
  });

  it.each([
    // [rule, scheduled_date, expected next]
    ['daily', TODAY, '2026-11-27'],
    ['daily', '2026-11-20', TODAY], // overdue: next occurrence is today, not in the past
    ['weekdays', '2026-11-27', '2026-11-30'], // Friday -> Monday
    ['weekdays', TODAY, '2026-11-27'],
    ['weekly', TODAY, '2026-12-03'],
    ['weekly', '2026-11-10', '2026-12-01'],
  ] as const)('repeating %s task on %s hands off to %s', async (rule, date, next) => {
    seed(
      makeTask({
        id: 'r',
        title: 'Gym',
        recurrence: rule,
        scheduled_date: date,
        due_date: '2026-12-31',
        priority: 'high',
        label: 'lbl',
        notes: 'n',
        estimated_minutes: 45,
        timebox_start: '07:00',
        timebox_end: '07:45',
        eisenhower_quadrant: 'schedule',
      }),
    );
    await store().toggleComplete('r');

    expect(byId('r')).toMatchObject({
      is_completed: true,
      completed_at: NOW.toISOString(),
      recurrence: null,
      scheduled_date: date,
    });
    const created = tasks().filter((x) => x.id !== 'r');
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      title: 'Gym',
      recurrence: rule,
      scheduled_date: next,
      is_completed: false,
      completed_at: null,
      due_date: '2026-12-31', // kept: it ends the series
      priority: 'high',
      label: 'lbl',
      notes: 'n',
      estimated_minutes: 45,
      timebox_start: '07:00',
      timebox_end: '07:45',
      eisenhower_quadrant: 'schedule',
      created_at: NOW.toISOString(),
    });
    expect(store().undoStack.map((e) => e.label)).toEqual(['Complete task']);
  });

  it('the due date ends a repeating task: the last occurrence before it just completes', async () => {
    seed(makeTask({ id: 'r', recurrence: 'daily', scheduled_date: TODAY, due_date: '2026-11-27' }));
    await store().toggleComplete('r');
    // Tomorrow is the due date itself, so it still comes once more...
    const last = tasks().find((x) => x.id !== 'r');
    expect(last).toMatchObject({ scheduled_date: '2026-11-27', recurrence: 'daily', due_date: '2026-11-27' });

    // ...and completing that one on the due date ends the series.
    await store().toggleComplete(last!.id);
    expect(tasks()).toHaveLength(2);
    expect(byId(last!.id)).toMatchObject({ is_completed: true });
  });

  it('an overdue repeating task past its due date does not come back when completed', async () => {
    seed(makeTask({ id: 'r', recurrence: 'daily', scheduled_date: '2026-11-20', due_date: '2026-11-22' }));
    await store().toggleComplete('r');
    expect(tasks()).toHaveLength(1);
    expect(byId('r')).toMatchObject({ is_completed: true });
  });

  it('a repeating task without a date counts from today', async () => {
    seed(makeTask({ id: 'r', recurrence: 'daily', scheduled_date: null }));
    await store().toggleComplete('r');
    expect(tasks().find((x) => x.id !== 'r')?.scheduled_date).toBe('2026-11-27');
  });

  it('reopening a completed repeating task does not create another occurrence', async () => {
    seed(makeTask({ id: 'r', recurrence: 'daily', is_completed: true, completed_at: NOW.toISOString() }));
    await store().toggleComplete('r');
    expect(tasks()).toHaveLength(1);
    expect(byId('r')).toMatchObject({ is_completed: false, completed_at: null, recurrence: 'daily' });
  });

  it('undo of completing a repeating task removes the new occurrence and reopens the original with its rule', async () => {
    seed(makeTask({ id: 'r', recurrence: 'daily', scheduled_date: TODAY }));
    await store().toggleComplete('r');
    expect(await store().undo()).toBe('Complete task');
    expect(tasks().map((x) => x.id)).toEqual(['r']);
    expect(byId('r')).toMatchObject({ is_completed: false, recurrence: 'daily', completed_at: null });
  });

  it('the next occurrence has the same id every time the task is completed', async () => {
    seed(makeTask({ id: 'r', recurrence: 'daily', scheduled_date: TODAY }));
    await store().toggleComplete('r');
    const first = tasks().find((x) => x.id !== 'r')!.id;
    expect(first).toBe(derivedId('r', 'next'));
    // Undo deletes it; completing again brings the same id back as one task.
    await store().undo();
    await store().toggleComplete('r');
    expect(
      tasks()
        .filter((x) => x.id !== 'r')
        .map((x) => x.id),
    ).toEqual([first]);
  });
});

describe('taskStore: navigation', () => {
  it('goToDate shows that week, puts the timebox and the month cursor on it', () => {
    store().goToDate('2027-01-14'); // Thursday
    expect(ymd(store().currentWeekStart)).toBe('2027-01-11');
    expect(store().timeboxDate).toBe('2027-01-14');
    expect(store().monthCursor).toBe('2027-01');
  });

  it('goToDate honours a Sunday week start', () => {
    useGeneralStore.setState({ weekStartsOn: 0 });
    store().goToDate('2027-01-14');
    expect(ymd(store().currentWeekStart)).toBe('2027-01-10');
  });

  it('navigateMonth moves the cursor across years and back to today', () => {
    useTaskStore.setState({ monthCursor: '2026-12' });
    store().navigateMonth('next');
    expect(store().monthCursor).toBe('2027-01');
    store().navigateMonth('prev');
    store().navigateMonth('prev');
    expect(store().monthCursor).toBe('2026-11');
    useTaskStore.setState({ monthCursor: '2020-03' });
    store().navigateMonth('today');
    expect(store().monthCursor).toBe('2026-11');
  });

  it("setView('month') opens on the timebox day's month", () => {
    useTaskStore.setState({ timeboxDate: '2027-02-03', monthCursor: '2026-11' });
    store().setView('month');
    expect(store()).toMatchObject({ currentView: 'month', monthCursor: '2027-02', timeboxDate: '2027-02-03' });
  });

  it("setView('today') snaps the timebox to today and keeps the month cursor", () => {
    useTaskStore.setState({ timeboxDate: '2027-02-03', monthCursor: '2027-05' });
    store().setView('today');
    expect(store()).toMatchObject({ currentView: 'today', timeboxDate: TODAY, monthCursor: '2027-05' });
  });

  it("setView('main') leaves timebox and month cursor alone", () => {
    useTaskStore.setState({ timeboxDate: '2027-02-03', monthCursor: '2027-05' });
    store().setView('main');
    expect(store()).toMatchObject({ currentView: 'main', timeboxDate: '2027-02-03', monthCursor: '2027-05' });
  });

  it('navigateWeek moves by seven days; navigateToToday returns to this week', () => {
    store().navigateWeek('next');
    expect(ymd(store().currentWeekStart)).toBe('2026-11-30');
    store().navigateWeek('prev');
    store().navigateWeek('prev');
    expect(ymd(store().currentWeekStart)).toBe('2026-11-16');
    store().navigateToToday();
    expect(ymd(store().currentWeekStart)).toBe('2026-11-23');
  });

  it('navigateTimeboxDate steps a day at a time and back to today', () => {
    store().navigateTimeboxDate('next');
    expect(store().timeboxDate).toBe('2026-11-27');
    store().navigateTimeboxDate('prev');
    store().navigateTimeboxDate('prev');
    expect(store().timeboxDate).toBe('2026-11-25');
    store().navigateTimeboxDate('today');
    expect(store().timeboxDate).toBe(TODAY);
  });

  it('refreshDay moves the timebox to the new day only if it was on today', () => {
    vi.setSystemTime(new Date(2026, 10, 27, 0, 5));
    store().refreshDay();
    expect(store()).toMatchObject({ today: '2026-11-27', timeboxDate: '2026-11-27' });

    useTaskStore.setState({ timeboxDate: '2026-12-10' });
    vi.setSystemTime(new Date(2026, 10, 28, 0, 5));
    store().refreshDay();
    expect(store()).toMatchObject({ today: '2026-11-28', timeboxDate: '2026-12-10' });
  });

  it('refreshDay keeps a week the user navigated to', () => {
    store().goToDate('2027-03-10');
    store().refreshDay();
    expect(ymd(store().currentWeekStart)).toBe('2027-03-08');
  });

  it('refreshDay moves the week along when it was showing the current one', () => {
    vi.setSystemTime(new Date(2026, 10, 30, 0, 5)); // Monday: a new week
    store().refreshDay();
    expect(ymd(store().currentWeekStart)).toBe('2026-11-30');
  });

  it('toggles panels and selection', () => {
    store().toggleBrainDump();
    store().toggleTimebox();
    store().selectTask('x');
    expect(store()).toMatchObject({ showBrainDump: false, showTimebox: false, selectedTaskId: 'x' });
  });
});
